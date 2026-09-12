import type { TenantRole, TrustedPermission } from '../core/types.js';

const ROLE_PERMISSIONS: Record<TenantRole, readonly TrustedPermission[]> = {
  organisation_admin: ['imports.execute', 'memberships.manage'],
  programme_director: ['imports.execute'],
  teacher: [],
  finance: [],
  viewer: [],
  guardian: [],
  learner: [],
};

export function roleHasPermission(role: TenantRole, permission: TrustedPermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function isTenantRole(value: string): value is TenantRole {
  return Object.hasOwn(ROLE_PERMISSIONS, value);
}
