import { randomUUID } from 'node:crypto';
import type { AuthorizationContext, TrustedAuditEvent } from '../core/types.js';

export class TrustedAuditWriter {
  build(input: {
    context: AuthorizationContext;
    action: string;
    targetType: string;
    targetId: string;
    requestId: string;
    approvalReference: string;
    result: 'completed' | 'failed';
    beforeSummary?: Record<string, unknown>;
    afterSummary?: Record<string, unknown>;
    failureReason?: string;
  }): TrustedAuditEvent {
    return {
      id: randomUUID(),
      actorId: input.context.actorId,
      organisationId: input.context.organisationId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      timestamp: new Date().toISOString(),
      requestId: input.requestId,
      correlationId: input.requestId,
      source: 'trusted-function',
      actorContext: {
        tenantRole: input.context.tenantRole,
        platformRole: input.context.platformRole,
        membershipId: input.context.membershipId,
        permission: input.context.permission,
      },
      beforeSummary: input.beforeSummary,
      afterSummary: input.afterSummary,
      approvalReference: input.approvalReference,
      result: input.result,
      failureReason: input.failureReason,
    };
  }
}
