import { describe, it, expect, afterEach } from 'vitest';
import {
  canAccessPortalGroup,
  getHomeRouteForRole,
  getVerifiedAuthContext,
  isValidRoleKey,
  setTestAuthContextOverride,
} from '../session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { MOCK_TENANT } from '@/lib/database/mock-data';

describe('Auth Session & Portal RBAC Guard Enforcement', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
  });

  it('validates role keys strictly and rejects unknown or unassigned roles', async () => {
    expect(isValidRoleKey('school_admin')).toBe(true);
    expect(isValidRoleKey('teacher')).toBe(true);
    expect(isValidRoleKey('unassigned')).toBe(false);

    setTestAuthContextOverride({
      userId: 'usr-unassigned',
      tenantId: MOCK_TENANT.id,
      roleKey: 'unassigned',
      fullName: 'New User',
    });

    const ctx = await getVerifiedAuthContext();
    await expect(assertAuthorized(ctx, 'students:view')).rejects.toThrow(/Access Denied/);
  });

  it('enforces portal boundary access rules per role', () => {
    const adminAllowed = ['platform_super_admin', 'school_admin', 'principal', 'accountant'];
    const teacherAllowed = ['platform_super_admin', 'school_admin', 'principal', 'teacher'];

    expect(canAccessPortalGroup('parent', adminAllowed)).toBe(false);
    expect(canAccessPortalGroup('student', adminAllowed)).toBe(false);
    expect(canAccessPortalGroup('teacher', adminAllowed)).toBe(false);
    expect(canAccessPortalGroup('teacher', teacherAllowed)).toBe(true);
    expect(canAccessPortalGroup('school_admin', ['platform_super_admin'])).toBe(false);

    expect(getHomeRouteForRole('teacher')).toBe('/portal/teacher');
    expect(getHomeRouteForRole('parent')).toBe('/portal/parent');
    expect(getHomeRouteForRole('unassigned')).toBe('/onboarding');
  });
});
