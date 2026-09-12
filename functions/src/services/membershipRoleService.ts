import { TrustedError } from '../core/errors.js';
import type { AuthorizationContext, BackendStore } from '../core/types.js';
import { membershipRoleCommandSchema } from '../validation/commandSchemas.js';
import { TrustedAuditWriter } from '../audit/trustedAuditWriter.js';
import { ActionLifecycleService } from './actionLifecycleService.js';

export class MembershipRoleService {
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
    const parsed = membershipRoleCommandSchema.safeParse(input.command);
    if (!parsed.success) throw new TrustedError('invalid-input', 'The role change request is invalid.');
    if (parsed.data.organisationId !== input.context.organisationId) {
      throw new TrustedError('unauthorized', 'The authorised organisation does not match the request.');
    }

    const membership = await this.store.getMembershipById(parsed.data.membershipId);
    if (!membership) throw new TrustedError('not-found', 'Membership not found.');
    if (membership.organisationId !== input.context.organisationId) {
      throw new TrustedError('unauthorized', 'Cross-organisation membership changes are not allowed.');
    }
    if (membership.membershipStatus !== 'active' || membership.status !== 'active') {
      throw new TrustedError('conflict', 'Only an active membership can be changed.');
    }
    if (
      membership.role === 'organisation_admin' &&
      parsed.data.newRole !== 'organisation_admin' &&
      await this.store.countActiveOrganisationAdmins(input.context.organisationId) <= 1
    ) {
      throw new TrustedError('conflict', 'An organisation must retain at least one active administrator.');
    }

    const reservation = await this.store.reserveIdempotency({
      key: parsed.data.idempotencyKey,
      operation: 'membership.role.change',
      actorId: input.context.actorId,
      organisationId: input.context.organisationId,
      requestId: input.requestId,
    });
    if (reservation.state === 'completed') return { ...reservation.result, duplicate: true };
    if (reservation.state === 'in-progress') throw new TrustedError('conflict', 'This role change is already executing.');

    const action = this.actions.createApproved({
      context: input.context,
      actionType: 'membership.role.change',
      payload: parsed.data,
      requestId: input.requestId,
    });

    try {
      await this.store.createAction(action);
      await this.store.markActionExecuting(action.id, new Date().toISOString());

      const result = {
        actionId: action.id,
        membershipId: membership.id,
        role: parsed.data.newRole,
        duplicate: false,
      };
      const audit = this.audit.build({
        context: input.context,
        action: 'MEMBERSHIP_ROLE_CHANGED',
        targetType: 'organisationMembership',
        targetId: membership.id,
        requestId: input.requestId,
        approvalReference: action.id,
        result: 'completed',
        beforeSummary: { role: membership.role },
        afterSummary: { role: parsed.data.newRole },
      });
      await this.store.commitMembershipRoleChange({
        action,
        idempotencyKey: parsed.data.idempotencyKey,
        membership,
        newRole: parsed.data.newRole,
        audit,
        result,
      });
      return result;
    } catch (error) {
      const failure = error instanceof TrustedError
        ? error
        : new TrustedError('dependency-failure', 'Role change execution failed.');
      const failedAudit = this.audit.build({
        context: input.context,
        action: 'MEMBERSHIP_ROLE_CHANGED',
        targetType: 'organisationMembership',
        targetId: membership.id,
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
