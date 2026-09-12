export type TrustedPermission = 'imports.execute' | 'memberships.manage';

export type TenantRole =
  | 'organisation_admin'
  | 'programme_director'
  | 'teacher'
  | 'finance'
  | 'viewer'
  | 'guardian'
  | 'learner';

export interface RequestIdentity {
  uid: string;
  token: Record<string, unknown>;
}

export interface AuthorizationContext {
  actorId: string;
  organisationId: string;
  membershipId: string | null;
  tenantRole: TenantRole | null;
  platformRole: 'super_admin' | null;
  permission: TrustedPermission;
}

export interface UserRecord {
  status?: string;
  accountStatus?: string;
  platformRole?: string | null;
}

export interface OrganisationRecord {
  status?: string;
  tenantStatus?: string;
}

export interface MembershipRecord {
  id: string;
  userId: string;
  organisationId: string;
  role: string;
  membershipStatus: string;
  status: string;
}

export type ActionState =
  | 'draft'
  | 'proposed'
  | 'approved'
  | 'executing'
  | 'completed'
  | 'failed'
  | 'rejected';

export interface TrustedAction {
  id: string;
  organisationId: string;
  actionType: string;
  state: ActionState;
  requestedBy: string;
  approvedBy: string | null;
  approvedAt: string | null;
  executedAt: string | null;
  payloadHash: string;
  payloadVersion: number;
  executionResult: Record<string, unknown> | null;
  requestId: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrustedAuditEvent {
  id: string;
  actorId: string;
  organisationId: string;
  action: string;
  targetType: string;
  targetId: string;
  timestamp: string;
  requestId: string;
  correlationId: string;
  source: 'trusted-function';
  actorContext: {
    tenantRole: TenantRole | null;
    platformRole: 'super_admin' | null;
    membershipId: string | null;
    permission: TrustedPermission;
  };
  beforeSummary?: Record<string, unknown>;
  afterSummary?: Record<string, unknown>;
  approvalReference: string;
  result: 'completed' | 'failed';
  failureReason?: string;
}

export interface IdempotencyReservation {
  state: 'reserved' | 'completed' | 'in-progress';
  result?: Record<string, unknown>;
}

export interface BackendStore {
  getUser(userId: string): Promise<UserRecord | null>;
  getOrganisation(organisationId: string): Promise<OrganisationRecord | null>;
  getMembership(userId: string, organisationId: string): Promise<MembershipRecord | null>;
  getMembershipById(membershipId: string): Promise<MembershipRecord | null>;
  countActiveOrganisationAdmins(organisationId: string): Promise<number>;
  reserveIdempotency(input: {
    key: string;
    operation: string;
    actorId: string;
    organisationId: string;
    requestId: string;
  }): Promise<IdempotencyReservation>;
  createAction(action: TrustedAction): Promise<void>;
  markActionExecuting(actionId: string, at: string): Promise<void>;
  commitBulkImport(input: {
    action: TrustedAction;
    idempotencyKey: string;
    job: Record<string, unknown>;
    collectionName: string;
    records: Array<{ id: string; data: Record<string, unknown> }>;
    audit: TrustedAuditEvent;
    result: Record<string, unknown>;
  }): Promise<void>;
  commitMembershipRoleChange(input: {
    action: TrustedAction;
    idempotencyKey: string;
    membership: MembershipRecord;
    newRole: TenantRole;
    audit: TrustedAuditEvent;
    result: Record<string, unknown>;
  }): Promise<void>;
  failAction(input: {
    actionId: string;
    idempotencyKey: string;
    audit: TrustedAuditEvent;
    failureCode: string;
  }): Promise<void>;
}
