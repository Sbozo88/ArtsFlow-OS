import { createHash, randomUUID } from 'node:crypto';
import type { AuthorizationContext, TrustedAction } from '../core/types.js';

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export function hashPayload(payload: unknown): string {
  return createHash('sha256').update(stableJson(payload)).digest('hex');
}

export class ActionLifecycleService {
  private readonly transitions: Record<TrustedAction['state'], readonly TrustedAction['state'][]> = {
    draft: ['proposed', 'rejected'],
    proposed: ['approved', 'rejected'],
    approved: ['executing', 'rejected'],
    executing: ['completed', 'failed'],
    completed: [],
    failed: [],
    rejected: [],
  };

  canTransition(from: TrustedAction['state'], to: TrustedAction['state']): boolean {
    return this.transitions[from].includes(to);
  }

  /**
   * Stage 5 uses an explicit self-approval policy for already-authorized org
   * administrators. The persisted lifecycle supports a separate approver when
   * policy is tightened; execution always requires an approved action record.
   */
  createApproved(input: {
    context: AuthorizationContext;
    actionType: string;
    payload: unknown;
    requestId: string;
  }): TrustedAction {
    const now = new Date().toISOString();
    return {
      id: randomUUID(),
      organisationId: input.context.organisationId,
      actionType: input.actionType,
      state: 'approved',
      requestedBy: input.context.actorId,
      approvedBy: input.context.actorId,
      approvedAt: now,
      executedAt: null,
      payloadHash: hashPayload(input.payload),
      payloadVersion: 1,
      executionResult: null,
      requestId: input.requestId,
      createdAt: now,
      updatedAt: now,
    };
  }
}
