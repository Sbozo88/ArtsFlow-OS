import { describe, expect, it } from 'vitest';
import { AuthorizationResolver } from '../auth/authorizationResolver.js';
import { TrustedError } from '../core/errors.js';
import type {
  BackendStore,
  IdempotencyReservation,
  MembershipRecord,
  OrganisationRecord,
  TrustedAction,
  TrustedAuditEvent,
  UserRecord,
} from '../core/types.js';
import { BulkImportService } from '../services/bulkImportService.js';
import { MembershipRoleService } from '../services/membershipRoleService.js';

class FakeStore implements BackendStore {
  users = new Map<string, UserRecord>();
  organisations = new Map<string, OrganisationRecord>();
  memberships = new Map<string, MembershipRecord>();
  idempotency = new Map<string, { state: string; operation: string; result?: Record<string, unknown> }>();
  actions = new Map<string, TrustedAction>();
  audits: TrustedAuditEvent[] = [];
  imported: Array<Record<string, unknown>> = [];
  failBulkCommit = false;

  async getUser(id: string) { return this.users.get(id) ?? null; }
  async getOrganisation(id: string) { return this.organisations.get(id) ?? null; }
  async getMembership(userId: string, organisationId: string) {
    return this.memberships.get(`mem_${userId}_${organisationId}`) ?? null;
  }
  async getMembershipById(id: string) { return this.memberships.get(id) ?? null; }
  async countActiveOrganisationAdmins(organisationId: string) {
    return [...this.memberships.values()].filter((membership) =>
      membership.organisationId === organisationId &&
      membership.role === 'organisation_admin' &&
      membership.membershipStatus === 'active' &&
      membership.status === 'active'
    ).length;
  }

  async reserveIdempotency(input: {
    key: string; operation: string; actorId: string; organisationId: string; requestId: string;
  }): Promise<IdempotencyReservation> {
    const key = `${input.organisationId}:${input.actorId}:${input.key}`;
    const existing = this.idempotency.get(key);
    if (existing?.operation !== undefined && existing.operation !== input.operation) {
      throw new TrustedError('conflict', 'Key belongs to another operation.');
    }
    if (existing?.state === 'completed') return { state: 'completed', result: existing.result };
    if (existing) return { state: 'in-progress' };
    this.idempotency.set(key, { state: 'executing', operation: input.operation });
    return { state: 'reserved' };
  }

  async createAction(action: TrustedAction) { this.actions.set(action.id, action); }
  async markActionExecuting(id: string, at: string) {
    const action = this.actions.get(id);
    if (action) this.actions.set(id, { ...action, state: 'executing', updatedAt: at });
  }

  async commitBulkImport(input: Parameters<BackendStore['commitBulkImport']>[0]) {
    if (this.failBulkCommit) throw new Error('database unavailable: sensitive internal detail');
    this.imported.push(...input.records.map((record) => record.data));
    this.audits.push(input.audit);
    this.actions.set(input.action.id, {
      ...input.action, state: 'completed', executionResult: input.result, executedAt: new Date().toISOString(),
    });
    this.idempotency.set(
      `${input.action.organisationId}:${input.action.requestedBy}:${input.idempotencyKey}`,
      { state: 'completed', operation: input.action.actionType, result: input.result },
    );
  }

  async commitMembershipRoleChange(input: Parameters<BackendStore['commitMembershipRoleChange']>[0]) {
    this.memberships.set(input.membership.id, { ...input.membership, role: input.newRole });
    this.audits.push(input.audit);
    this.actions.set(input.action.id, { ...input.action, state: 'completed', executionResult: input.result });
    this.idempotency.set(
      `${input.action.organisationId}:${input.action.requestedBy}:${input.idempotencyKey}`,
      { state: 'completed', operation: input.action.actionType, result: input.result },
    );
  }

  async failAction(input: Parameters<BackendStore['failAction']>[0]) {
    const action = this.actions.get(input.actionId);
    if (action) this.actions.set(input.actionId, { ...action, state: 'failed' });
    this.audits.push(input.audit);
  }
}

function activeMembership(userId: string, organisationId: string, role = 'organisation_admin'): MembershipRecord {
  return {
    id: `mem_${userId}_${organisationId}`,
    userId,
    organisationId,
    role,
    membershipStatus: 'active',
    status: 'active',
  };
}

function setup() {
  const store = new FakeStore();
  store.users.set('admin-a', { status: 'active' });
  store.users.set('teacher-a', { status: 'active' });
  store.users.set('platform-admin', { status: 'active', platformRole: 'super_admin' });
  store.organisations.set('org-a', { status: 'active', tenantStatus: 'active' });
  store.organisations.set('org-b', { status: 'active', tenantStatus: 'active' });
  store.memberships.set('mem_admin-a_org-a', activeMembership('admin-a', 'org-a'));
  store.memberships.set('mem_teacher-a_org-a', activeMembership('teacher-a', 'org-a', 'teacher'));
  return { store, resolver: new AuthorizationResolver(store) };
}

const identity = (uid: string, token: Record<string, unknown> = {}) => ({ uid, token });

async function adminContext(store: FakeStore) {
  return new AuthorizationResolver(store).resolve({
    identity: identity('admin-a'), organisationId: 'org-a', permission: 'imports.execute',
  });
}

function validImport(overrides: Record<string, unknown> = {}) {
  return {
    organisationId: 'org-a',
    idempotencyKey: 'import-key-0001',
    entityType: 'learner',
    fileName: 'learners.csv',
    rows: [{ firstName: 'Amina', lastName: 'Dube' }],
    ...overrides,
  };
}

describe('canonical authorization resolution', () => {
  it('rejects an unauthenticated request', async () => {
    const { resolver } = setup();
    await expect(resolver.resolve({ identity: null, organisationId: 'org-a', permission: 'imports.execute' }))
      .rejects.toMatchObject({ code: 'unauthenticated' });
  });

  it('rejects an inactive membership', async () => {
    const { store, resolver } = setup();
    store.memberships.set('mem_admin-a_org-a', { ...activeMembership('admin-a', 'org-a'), membershipStatus: 'disabled' });
    await expect(resolver.resolve({ identity: identity('admin-a'), organisationId: 'org-a', permission: 'imports.execute' }))
      .rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('rejects a forged organisation ID', async () => {
    const { resolver } = setup();
    await expect(resolver.resolve({ identity: identity('admin-a'), organisationId: 'org-b', permission: 'imports.execute' }))
      .rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('rejects a suspended organisation', async () => {
    const { store, resolver } = setup();
    store.organisations.set('org-a', { status: 'active', tenantStatus: 'suspended' });
    await expect(resolver.resolve({ identity: identity('admin-a'), organisationId: 'org-a', permission: 'imports.execute' }))
      .rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('rejects an insufficient tenant role', async () => {
    const { resolver } = setup();
    await expect(resolver.resolve({ identity: identity('teacher-a'), organisationId: 'org-a', permission: 'imports.execute' }))
      .rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('allows a platform admin through trusted platform authority', async () => {
    const { resolver } = setup();
    await expect(resolver.resolve({ identity: identity('platform-admin'), organisationId: 'org-b', permission: 'memberships.manage' }))
      .resolves.toMatchObject({ actorId: 'platform-admin', platformRole: 'super_admin', membershipId: null });
  });
});

describe('trusted bulk import', () => {
  it('revalidates imports and rejects a row accepted only by the browser', async () => {
    const { store } = setup();
    const service = new BulkImportService(store);
    await expect(service.execute({
      context: await adminContext(store),
      command: validImport({ rows: [{ firstName: 'Missing surname' }] }),
      requestId: 'req-revalidate',
    })).rejects.toMatchObject({ code: 'invalid-input' });
    expect(store.imported).toHaveLength(0);
  });

  it('rejects an invalid payload', async () => {
    const { store } = setup();
    await expect(new BulkImportService(store).execute({
      context: await adminContext(store), command: { organisationId: 'org-a' }, requestId: 'req-invalid',
    })).rejects.toMatchObject({ code: 'invalid-input' });
  });

  it('creates an immutable trusted audit event after execution', async () => {
    const { store } = setup();
    const result = await new BulkImportService(store).execute({
      context: await adminContext(store), command: validImport(), requestId: 'req-audit',
    });
    expect(result).toMatchObject({ importedRows: 1, duplicate: false });
    expect(store.audits).toHaveLength(1);
    expect(store.audits[0]).toMatchObject({
      actorId: 'admin-a', organisationId: 'org-a', requestId: 'req-audit',
      source: 'trusted-function', result: 'completed', action: 'BULK_IMPORT_EXECUTED',
    });
    expect(store.audits[0]?.approvalReference).toBe(result.actionId);
  });

  it('returns the stored result for a duplicate idempotency key', async () => {
    const { store } = setup();
    const service = new BulkImportService(store);
    const context = await adminContext(store);
    await service.execute({ context, command: validImport(), requestId: 'req-first' });
    const duplicate = await service.execute({ context, command: validImport(), requestId: 'req-retry' });
    expect(duplicate).toMatchObject({ importedRows: 1, duplicate: true });
    expect(store.imported).toHaveLength(1);
    expect(store.audits).toHaveLength(1);
  });

  it('records a sanitized failure audit when the backend fails', async () => {
    const { store } = setup();
    store.failBulkCommit = true;
    await expect(new BulkImportService(store).execute({
      context: await adminContext(store), command: validImport(), requestId: 'req-failure',
    })).rejects.toMatchObject({ code: 'dependency-failure', message: 'Import execution failed.' });
    expect(store.audits).toHaveLength(1);
    expect(store.audits[0]).toMatchObject({ result: 'failed', failureReason: 'dependency-failure' });
    expect(JSON.stringify(store.audits[0])).not.toContain('sensitive internal detail');
  });
});

describe('reference privileged mutation', () => {
  it('blocks a cross-tenant membership role attack', async () => {
    const { store } = setup();
    store.memberships.set('mem_target_org-b', activeMembership('target', 'org-b', 'viewer'));
    const context = await new AuthorizationResolver(store).resolve({
      identity: identity('admin-a'), organisationId: 'org-a', permission: 'memberships.manage',
    });
    await expect(new MembershipRoleService(store).execute({
      context,
      command: {
        organisationId: 'org-a', idempotencyKey: 'role-key-0001',
        membershipId: 'mem_target_org-b', newRole: 'organisation_admin',
      },
      requestId: 'req-cross-tenant',
    })).rejects.toMatchObject({ code: 'unauthorized' });
    expect(store.memberships.get('mem_target_org-b')?.role).toBe('viewer');
  });
});
