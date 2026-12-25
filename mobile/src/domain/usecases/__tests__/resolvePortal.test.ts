import {
  hasAnyRole,
  isPartnerUser,
  resolvePortalByRoles,
} from '@/domain/usecases/resolvePortal';

describe('resolvePortal use-cases', () => {
  it('routes Customer to customer portal', () => {
    expect(resolvePortalByRoles(['Customer'])).toBe('customer');
    expect(isPartnerUser(['Customer'])).toBe(false);
  });

  it('routes Employee / BusinessOwner / BusinessManager to partner portal by default', () => {
    expect(resolvePortalByRoles(['Employee'])).toBe('partner');
    expect(resolvePortalByRoles(['BusinessOwner', 'Customer'])).toBe('partner');
    expect(resolvePortalByRoles(['BusinessManager'])).toBe('partner');
    expect(isPartnerUser(['Employee'])).toBe(true);
  });

  it('allows partner users to switch to customer mode via preferredPortal', () => {
    expect(resolvePortalByRoles(['BusinessOwner'], 'customer')).toBe('customer');
  });

  it('routes pure SystemAdmin to superadmin_web_only', () => {
    expect(resolvePortalByRoles(['SystemAdmin'])).toBe('superadmin_web_only');
  });

  it('checks single and multiple roles accurately with hasAnyRole', () => {
    expect(hasAnyRole(['Customer', 'Employee'], 'Employee')).toBe(true);
    expect(hasAnyRole(['Customer'], ['BusinessOwner', 'BusinessManager'])).toBe(false);
  });
});
