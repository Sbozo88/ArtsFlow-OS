import { TrustedError } from '../core/errors.js';
import type {
  AuthorizationContext,
  BackendStore,
  RequestIdentity,
  TrustedPermission,
} from '../core/types.js';
import { isTenantRole, roleHasPermission } from './permissions.js';

const OPERATIONAL_TENANT_STATES = new Set(['active', 'trial', 'provisioning']);

export class AuthorizationResolver {
  constructor(private readonly store: BackendStore) {}

  async resolve(input: {
    identity: RequestIdentity | null;
    organisationId: string;
    permission: TrustedPermission;
  }): Promise<AuthorizationContext> {
    const { identity, organisationId, permission } = input;
    if (!identity?.uid) throw new TrustedError('unauthenticated', 'Sign in is required.');

    const [user, organisation] = await Promise.all([
      this.store.getUser(identity.uid),
      this.store.getOrganisation(organisationId),
    ]);

    if (user && (user.status === 'disabled' || user.accountStatus === 'disabled')) {
      throw new TrustedError('unauthorized', 'This account is not active.');
    }
    if (!organisation) throw new TrustedError('not-found', 'Organisation not found.');

    const organisationState = organisation.tenantStatus ?? organisation.status;
    if (!organisationState || !OPERATIONAL_TENANT_STATES.has(organisationState)) {
      throw new TrustedError('unauthorized', 'This organisation is not operational.');
    }

    const platformRole = identity.token.platform_role === 'super_admin' || user?.platformRole === 'super_admin'
      ? 'super_admin'
      : null;
    if (platformRole === 'super_admin') {
      return {
        actorId: identity.uid,
        organisationId,
        membershipId: null,
        tenantRole: null,
        platformRole,
        permission,
      };
    }

    const membership = await this.store.getMembership(identity.uid, organisationId);
    if (
      !membership ||
      membership.userId !== identity.uid ||
      membership.organisationId !== organisationId ||
      membership.membershipStatus !== 'active' ||
      membership.status !== 'active' ||
      !isTenantRole(membership.role)
    ) {
      throw new TrustedError('unauthorized', 'An active organisation membership is required.');
    }
    if (!roleHasPermission(membership.role, permission)) {
      throw new TrustedError('unauthorized', 'You do not have permission to perform this action.');
    }

    return {
      actorId: identity.uid,
      organisationId,
      membershipId: membership.id,
      tenantRole: membership.role,
      platformRole: null,
      permission,
    };
  }
}
