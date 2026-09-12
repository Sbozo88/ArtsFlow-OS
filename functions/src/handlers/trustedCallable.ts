import { randomUUID } from 'node:crypto';
import * as logger from 'firebase-functions/logger';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { TrustedError, toHttpsError } from '../core/errors.js';
import type { RequestIdentity, TrustedPermission } from '../core/types.js';
import { trustedRuntime } from '../runtime.js';

function requestIdentity(request: CallableRequest<unknown>): RequestIdentity | null {
  if (!request.auth) return null;
  return { uid: request.auth.uid, token: request.auth.token as Record<string, unknown> };
}

function organisationEnvelope(data: unknown): string {
  if (!data || typeof data !== 'object') throw new TrustedError('invalid-input', 'A request payload is required.');
  const organisationId = (data as Record<string, unknown>).organisationId;
  if (typeof organisationId !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/.test(organisationId)) {
    throw new TrustedError('invalid-input', 'A valid organisation is required.');
  }
  return organisationId;
}

async function executeTrusted<T>(input: {
  request: CallableRequest<unknown>;
  operation: string;
  permission: TrustedPermission;
  service: (context: Awaited<ReturnType<typeof trustedRuntime.authorization.resolve>>, requestId: string) => Promise<T>;
}): Promise<T> {
  const startedAt = Date.now();
  const requestId = input.request.rawRequest.get('x-cloud-trace-context')?.split('/')[0] ?? randomUUID();
  let actorId: string | undefined;
  let organisationId: string | undefined;
  try {
    organisationId = organisationEnvelope(input.request.data);
    const identity = requestIdentity(input.request);
    actorId = identity?.uid;
    const context = await trustedRuntime.authorization.resolve({
      identity,
      organisationId,
      permission: input.permission,
    });
    const result = await input.service(context, requestId);
    logger.info('trusted_operation', {
      requestId, actorId, organisationId, operation: input.operation,
      result: 'completed', durationMs: Date.now() - startedAt,
    });
    return result;
  } catch (error) {
    const safeError = error instanceof TrustedError ? error : new TrustedError('internal-error', 'The operation failed.');
    logger.error('trusted_operation', {
      requestId, actorId, organisationId, operation: input.operation,
      result: 'failed', errorCode: safeError.code, durationMs: Date.now() - startedAt,
    });
    throw toHttpsError(error);
  }
}

export function handleBulkImport(request: CallableRequest<unknown>): Promise<Record<string, unknown>> {
  return executeTrusted({
    request,
    operation: 'bulk-import.execute',
    permission: 'imports.execute',
    service: (context, requestId) => trustedRuntime.bulkImports.execute({ context, command: request.data, requestId }),
  });
}

export function handleMembershipRoleChange(request: CallableRequest<unknown>): Promise<Record<string, unknown>> {
  return executeTrusted({
    request,
    operation: 'membership.role.change',
    permission: 'memberships.manage',
    service: (context, requestId) => trustedRuntime.membershipRoles.execute({ context, command: request.data, requestId }),
  });
}
