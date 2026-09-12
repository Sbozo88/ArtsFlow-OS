import { createHash } from 'node:crypto';
import { TrustedError } from '../core/errors.js';
import type { AuthorizationContext, BackendStore } from '../core/types.js';
import { bulkImportCommandSchema, validateImportRows } from '../validation/commandSchemas.js';
import { TrustedAuditWriter } from '../audit/trustedAuditWriter.js';
import { ActionLifecycleService } from './actionLifecycleService.js';

const COLLECTION_BY_ENTITY = {
  learner: 'learners',
  staff: 'staff',
  guardian: 'guardians',
  programme: 'programmes',
  group: 'programmeGroups',
  enrolment: 'enrolments',
} as const;

function recordId(actionId: string, index: number): string {
  return `imp_${createHash('sha256').update(`${actionId}:${index}`).digest('hex').slice(0, 24)}`;
}

export class BulkImportService {
  constructor(
    private readonly store: BackendStore,
    private readonly actions = new ActionLifecycleService(),
    private readonly audit = new TrustedAuditWriter(),
  ) {}

  async execute(input: {
    context: AuthorizationContext;
    command: unknown;
    requestId: string;
  }): Promise<Record<string, unknown>> {
    const parsed = bulkImportCommandSchema.safeParse(input.command);
    if (!parsed.success) {
      throw new TrustedError('invalid-input', 'The import request is invalid.', {
        issues: parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
      });
    }
    if (parsed.data.organisationId !== input.context.organisationId) {
      throw new TrustedError('unauthorized', 'The authorised organisation does not match the request.');
    }

    // This is deliberately repeated on the trusted side. Browser validation is advisory only.
    const rows = validateImportRows(parsed.data);
    const reservation = await this.store.reserveIdempotency({
      key: parsed.data.idempotencyKey,
      operation: 'bulk-import.execute',
      actorId: input.context.actorId,
      organisationId: input.context.organisationId,
      requestId: input.requestId,
    });
    if (reservation.state === 'completed') return { ...reservation.result, duplicate: true };
    if (reservation.state === 'in-progress') {
      throw new TrustedError('conflict', 'This import request is already executing.');
    }

    const action = this.actions.createApproved({
      context: input.context,
      actionType: 'bulk-import.execute',
      payload: parsed.data,
      requestId: input.requestId,
    });
    const jobId = `job_${action.id}`;

    try {
      await this.store.createAction(action);
      await this.store.markActionExecuting(action.id, new Date().toISOString());
      const now = new Date().toISOString();
      const records = rows.map((row, index) => ({
        id: recordId(action.id, index),
        data: {
          ...row,
          id: recordId(action.id, index),
          organisationId: input.context.organisationId,
          createdAt: now,
          updatedAt: now,
          createdBy: input.context.actorId,
          updatedBy: input.context.actorId,
          status: 'active',
          schemaVersion: 1,
          ...(parsed.data.entityType === 'learner' ? { learnerStatus: 'active' } : {}),
          ...(parsed.data.entityType === 'staff' ? { staffStatus: 'active' } : {}),
        },
      }));
      const result = {
        actionId: action.id,
        jobId,
        importedRows: records.length,
        failedRows: 0,
        duplicate: false,
      };
      const audit = this.audit.build({
        context: input.context,
        action: 'BULK_IMPORT_EXECUTED',
        targetType: 'importJob',
        targetId: jobId,
        requestId: input.requestId,
        approvalReference: action.id,
        result: 'completed',
        afterSummary: { entityType: parsed.data.entityType, importedRows: records.length },
      });
      await this.store.commitBulkImport({
        action,
        idempotencyKey: parsed.data.idempotencyKey,
        collectionName: COLLECTION_BY_ENTITY[parsed.data.entityType],
        records,
        job: {
          id: jobId,
          organisationId: input.context.organisationId,
          entityType: parsed.data.entityType,
          jobStatus: 'completed',
          mode: 'create_only',
          fileUrl: parsed.data.fileName ?? 'browser-upload.csv',
          totalRows: rows.length,
          validRows: rows.length,
          invalidRows: 0,
          importedRows: rows.length,
          updatedRows: 0,
          skippedRows: 0,
          failedRows: 0,
          actionId: action.id,
          createdAt: now,
          updatedAt: now,
          createdBy: input.context.actorId,
          updatedBy: input.context.actorId,
          status: 'active',
          schemaVersion: 1,
        },
        audit,
        result,
      });
      return result;
    } catch (error) {
      const failure = error instanceof TrustedError ? error : new TrustedError('dependency-failure', 'Import execution failed.');
      const failedAudit = this.audit.build({
        context: input.context,
        action: 'BULK_IMPORT_EXECUTED',
        targetType: 'importJob',
        targetId: jobId,
        requestId: input.requestId,
        approvalReference: action.id,
        result: 'failed',
        failureReason: failure.code,
      });
      await this.store.failAction({
        actionId: action.id,
        idempotencyKey: parsed.data.idempotencyKey,
        audit: failedAudit,
        failureCode: failure.code,
      }).catch(() => undefined);
      throw failure;
    }
  }
}
