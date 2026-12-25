import type { PortalTarget, Role } from '@/domain/entities/user';

const PARTNER_ROLES: readonly Role[] = ['BusinessOwner', 'BusinessManager', 'Employee'];

export function hasAnyRole(userRoles: readonly Role[], target: Role | readonly Role[]): boolean {
  if (Array.isArray(target)) {
    return target.some((role) => userRoles.includes(role));
  }
  return userRoles.includes(target as Role);
}

export function isPartnerUser(userRoles: readonly Role[]): boolean {
  return hasAnyRole(userRoles, PARTNER_ROLES);
}

export function resolvePortalByRoles(
  userRoles: readonly Role[],
  preferredPortal?: 'customer' | 'partner',
): PortalTarget {
  if (userRoles.includes('SystemAdmin') && !isPartnerUser(userRoles) && !userRoles.includes('Customer')) {
    return 'superadmin_web_only';
  }

  const canUsePartner = isPartnerUser(userRoles);
  if (canUsePartner && preferredPortal === 'customer') {
    return 'customer';
  }
  if (canUsePartner) {
    return 'partner';
  }

  return 'customer';
}
