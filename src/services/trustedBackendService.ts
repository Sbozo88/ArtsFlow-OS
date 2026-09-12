import { httpsCallable } from 'firebase/functions';
import { functions } from '../lib/firebase';

export type TrustedImportEntity = 'learner' | 'staff' | 'guardian' | 'programme' | 'group' | 'enrolment';

export interface ExecuteBulkImportRequest {
  organisationId: string;
  idempotencyKey: string;
  entityType: TrustedImportEntity;
  fileName?: string;
  rows: Array<Record<string, unknown>>;
}

export interface ExecuteBulkImportResult {
  actionId: string;
  jobId: string;
  importedRows: number;
  failedRows: number;
  duplicate: boolean;
}

export interface ChangeMembershipRoleRequest {
  organisationId: string;
  idempotencyKey: string;
  membershipId: string;
  newRole: 'organisation_admin' | 'programme_director' | 'teacher' | 'finance' | 'viewer';
}

export interface ChangeMembershipRoleResult {
  actionId: string;
  membershipId: string;
  role: ChangeMembershipRoleRequest['newRole'];
  duplicate: boolean;
}

export const trustedBackendService = {
  async executeBulkImport(request: ExecuteBulkImportRequest): Promise<ExecuteBulkImportResult> {
    const executeBulkImportCallable = httpsCallable<ExecuteBulkImportRequest, ExecuteBulkImportResult>(
      functions,
      'executeBulkImport',
      { timeout: 300_000 },
    );
    const response = await executeBulkImportCallable(request);
    return response.data;
  },
  async changeMembershipRole(request: ChangeMembershipRoleRequest): Promise<ChangeMembershipRoleResult> {
    const changeMembershipRoleCallable = httpsCallable<ChangeMembershipRoleRequest, ChangeMembershipRoleResult>(
      functions,
      'changeMembershipRole',
    );
    const response = await changeMembershipRoleCallable(request);
    return response.data;
  },
};
