import { createHash } from 'node:crypto';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import type {
  BackendStore,
  IdempotencyReservation,
  MembershipRecord,
  OrganisationRecord,
  TrustedAction,
  UserRecord,
} from '../core/types.js';
import { TrustedError } from '../core/errors.js';

function idempotencyDocumentId(actorId: string, organisationId: string, key: string): string {
  return createHash('sha256').update(`${organisationId}:${actorId}:${key}`).digest('hex');
}

export class FirestoreBackendStore implements BackendStore {
  constructor(private readonly db: Firestore = getFirestore()) {}

  async getUser(userId: string): Promise<UserRecord | null> {
    const snapshot = await this.db.doc(`users/${userId}`).get();
    return snapshot.exists ? snapshot.data() as UserRecord : null;
  }

  async getOrganisation(organisationId: string): Promise<OrganisationRecord | null> {
    const snapshot = await this.db.doc(`organisations/${organisationId}`).get();
    return snapshot.exists ? snapshot.data() as OrganisationRecord : null;
  }

  async getMembership(userId: string, organisationId: string): Promise<MembershipRecord | null> {
    const id = `mem_${userId}_${organisationId}`;
    const snapshot = await this.db.doc(`organisationMemberships/${id}`).get();
    return snapshot.exists ? { id: snapshot.id, ...snapshot.data() } as MembershipRecord : null;
  }

  async getMembershipById(membershipId: string): Promise<MembershipRecord | null> {
    const snapshot = await this.db.doc(`organisationMemberships/${membershipId}`).get();
    return snapshot.exists ? { id: snapshot.id, ...snapshot.data() } as MembershipRecord : null;
  }

  async countActiveOrganisationAdmins(organisationId: string): Promise<number> {
    const snapshot = await this.db.collection('organisationMemberships')
      .where('organisationId', '==', organisationId)
      .where('role', '==', 'organisation_admin')
      .where('membershipStatus', '==', 'active')
      .where('status', '==', 'active')
      .count()
      .get();
    return snapshot.data().count;
  }

  async reserveIdempotency(input: {
    key: string;
    operation: string;
    actorId: string;
    organisationId: string;
    requestId: string;
  }): Promise<IdempotencyReservation> {
    const id = idempotencyDocumentId(input.actorId, input.organisationId, input.key);
    const ref = this.db.doc(`trustedIdempotency/${id}`);
    try {
      await ref.create({
        id,
        ...input,
        state: 'executing',
        createdAt: new Date().toISOString(),
      });
      return { state: 'reserved' };
    } catch (error) {
      const existing = await ref.get();
      if (!existing.exists) throw error;
      const data = existing.data() as { operation?: string; state?: string; result?: Record<string, unknown> };
      if (data.operation !== input.operation) {
        throw new TrustedError('conflict', 'The idempotency key was used for another operation.');
      }
      await ref.update({ retryCount: FieldValue.increment(1), lastRetriedAt: new Date().toISOString() });
      if (data.state === 'completed') return { state: 'completed', result: data.result };
      return { state: 'in-progress' };
    }
  }

  async createAction(action: TrustedAction): Promise<void> {
    await this.db.doc(`trustedActions/${action.id}`).create(action);
  }

  async markActionExecuting(actionId: string, at: string): Promise<void> {
    await this.db.doc(`trustedActions/${actionId}`).update({ state: 'executing', updatedAt: at });
  }

  async commitBulkImport(input: Parameters<BackendStore['commitBulkImport']>[0]): Promise<void> {
    // Each imported document has an action-derived ID. This makes the write set
    // deterministic and prevents a retry from creating a second copy.
    for (let index = 0; index < input.records.length; index += 400) {
      const batch = this.db.batch();
      for (const record of input.records.slice(index, index + 400)) {
        batch.create(this.db.doc(`${input.collectionName}/${record.id}`), record.data);
      }
      await batch.commit();
    }

    const actionRef = this.db.doc(`trustedActions/${input.action.id}`);
    const idempotencyRef = this.db.doc(`trustedIdempotency/${idempotencyDocumentId(
      input.action.requestedBy,
      input.action.organisationId,
      input.idempotencyKey,
    )}`);
    const auditRef = this.db.doc(`trustedAuditEvents/${input.audit.id}`);
    const jobRef = this.db.doc(`importJobs/${String(input.job.id)}`);
    const now = new Date().toISOString();
    await this.db.runTransaction(async (transaction) => {
      transaction.create(jobRef, input.job);
      transaction.update(actionRef, {
        state: 'completed',
        executedAt: now,
        updatedAt: now,
        executionResult: input.result,
      });
      transaction.update(idempotencyRef, { state: 'completed', result: input.result, completedAt: now });
      transaction.create(auditRef, input.audit);
    });
  }

  async commitMembershipRoleChange(input: Parameters<BackendStore['commitMembershipRoleChange']>[0]): Promise<void> {
    const membershipRef = this.db.doc(`organisationMemberships/${input.membership.id}`);
    const actionRef = this.db.doc(`trustedActions/${input.action.id}`);
    const idempotencyRef = this.db.doc(`trustedIdempotency/${idempotencyDocumentId(
      input.action.requestedBy,
      input.action.organisationId,
      input.idempotencyKey,
    )}`);
    const auditRef = this.db.doc(`trustedAuditEvents/${input.audit.id}`);
    const now = new Date().toISOString();
    await this.db.runTransaction(async (transaction) => {
      const current = await transaction.get(membershipRef);
      if (!current.exists || current.data()?.organisationId !== input.action.organisationId) {
        throw new TrustedError('unauthorized', 'Membership scope changed before execution.');
      }
      if (current.data()?.role === 'organisation_admin' && input.newRole !== 'organisation_admin') {
        const adminQuery = this.db.collection('organisationMemberships')
          .where('organisationId', '==', input.action.organisationId)
          .where('role', '==', 'organisation_admin')
          .where('membershipStatus', '==', 'active')
          .where('status', '==', 'active');
        const activeAdmins = await transaction.get(adminQuery);
        if (activeAdmins.size <= 1) {
          throw new TrustedError('conflict', 'An organisation must retain at least one active administrator.');
        }
      }
      transaction.update(membershipRef, {
        role: input.newRole,
        updatedAt: now,
        updatedBy: input.action.requestedBy,
      });
      transaction.update(actionRef, {
        state: 'completed',
        executedAt: now,
        updatedAt: now,
        executionResult: input.result,
      });
      transaction.update(idempotencyRef, { state: 'completed', result: input.result, completedAt: now });
      transaction.create(auditRef, input.audit);
    });
  }

  async failAction(input: Parameters<BackendStore['failAction']>[0]): Promise<void> {
    const actionRef = this.db.doc(`trustedActions/${input.actionId}`);
    const action = await actionRef.get();
    if (!action.exists) return;
    const actionData = action.data() as TrustedAction;
    const idempotencyRef = this.db.doc(`trustedIdempotency/${idempotencyDocumentId(
      actionData.requestedBy,
      actionData.organisationId,
      input.idempotencyKey,
    )}`);
    const now = new Date().toISOString();
    await this.db.runTransaction(async (transaction) => {
      transaction.update(actionRef, {
        state: 'failed',
        executedAt: now,
        updatedAt: now,
        executionResult: { error: input.failureCode },
      });
      transaction.update(idempotencyRef, { state: 'failed', failureCode: input.failureCode, failedAt: now });
      transaction.create(this.db.doc(`trustedAuditEvents/${input.audit.id}`), input.audit);
    });
  }
}
