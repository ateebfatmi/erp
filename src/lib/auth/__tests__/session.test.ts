import { describe, it, expect, afterEach } from 'vitest';
import {
  canAccessPortalGroup,
  getHomeRouteForRole,
  getVerifiedAuthContext,
  isValidRoleKey,
  setTestAuthContextOverride,
} from '../session';
import { assertAuthorized, authorizeApiRequest } from '@/lib/permissions/evaluator';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { decideApprovalTaskAction } from '@/modules/operations/actions';
import { resolveSafetyIncidentAction } from '@/modules/security/actions';
import { approveLessonPlanAction } from '@/modules/academics/actions';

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

  it('blocks unauthorized roles on Server Actions and API route guards', async () => {
    setTestAuthContextOverride({
      userId: 'usr-teacher-1',
      tenantId: MOCK_TENANT.id,
      roleKey: 'teacher',
      fullName: 'Mrs. Sunita Deshmukh',
    });

    const approvalRes = await decideApprovalTaskAction({ taskId: 'tsk-1', action: 'approve' });
    expect(approvalRes.success).toBe(false);
    expect(approvalRes.error).toContain('Executive approval');

    const safetyRes = await resolveSafetyIncidentAction({ incidentId: 'inc-1', notes: 'Done' });
    expect(safetyRes.success).toBe(false);
    expect(safetyRes.error).toContain('Access Denied');

    const lpApproveRes = await approveLessonPlanAction('lp-1');
    expect(lpApproveRes.success).toBe(false);
    expect(lpApproveRes.error).toContain('Access Denied');

    const apiDenied = await authorizeApiRequest('reports:financial');
    expect(apiDenied.errorResponse?.status).toBe(403);
  });
});
