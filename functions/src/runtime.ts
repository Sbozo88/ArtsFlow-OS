import { initializeApp, getApps } from 'firebase-admin/app';
import { AuthorizationResolver } from './auth/authorizationResolver.js';
import { FirestoreBackendStore } from './infrastructure/firestoreBackendStore.js';
import { BulkImportService } from './services/bulkImportService.js';
import { MembershipRoleService } from './services/membershipRoleService.js';

if (getApps().length === 0) initializeApp();

const store = new FirestoreBackendStore();

export const trustedRuntime = {
  authorization: new AuthorizationResolver(store),
  bulkImports: new BulkImportService(store),
  membershipRoles: new MembershipRoleService(store),
};
