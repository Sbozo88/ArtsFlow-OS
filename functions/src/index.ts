import { onCall } from 'firebase-functions/v2/https';
import { handleBulkImport, handleMembershipRoleChange } from './handlers/trustedCallable.js';

const trustedCallableOptions = {
  region: 'africa-south1',
  timeoutSeconds: 300,
  memory: '512MiB' as const,
  maxInstances: 10,
  concurrency: 20,
};

export const executeBulkImport = onCall(trustedCallableOptions, handleBulkImport);
export const changeMembershipRole = onCall(trustedCallableOptions, handleMembershipRoleChange);
