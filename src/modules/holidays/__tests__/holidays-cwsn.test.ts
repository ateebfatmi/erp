import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import { updateCwsnIepGoalAction } from '@/modules/students/actions';
import { addSchoolHolidayAction } from '../actions';

describe('CWSN IEP Persistence & School Holiday Gazette Actions', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists CWSN IEP goal milestone updates across cold starts and allows teacher/admin edits while blocking parent', async () => {
    const dbRows = new Map<string, unknown>();
    const adapter: DomainPersistenceAdapter = {
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    };
    setDomainPersistenceAdapter(adapter);

    const tenantId = 'tenant-dpga-delhi';
    setTestAuthContextOverride({
      userId: 'parent-1',
      tenantId,
      roleKey: 'parent',
    });

    const profiles = await repository.getCwsnProfiles(tenantId);
    const firstProfile = profiles[0];
    const firstGoal = firstProfile.termGoals[0];

    const parentTry = await updateCwsnIepGoalAction({
      studentId: firstProfile.id,
      goalId: firstGoal.id,
      status: 'ACHIEVED',
      progressPercentage: 100,
    });
    expect(parentTry.success).toBe(false);

    setTestAuthContextOverride({
      userId: 'teacher-1',
      tenantId,
      roleKey: 'teacher',
    });

    const teacherSave = await updateCwsnIepGoalAction({
      studentId: firstProfile.id,
      goalId: firstGoal.id,
      status: 'ACHIEVED',
      progressPercentage: 95,
      educatorNotes: 'Reading fluency benchmark exceeded with extra time aid.',
    });
    expect(teacherSave.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getCwsnProfiles(tenantId);
    const savedGoal = hydrated
      .find((p) => p.id === firstProfile.id)
      ?.termGoals.find((g) => g.id === firstGoal.id);
    expect(savedGoal?.status).toBe('ACHIEVED');
    expect(savedGoal?.progressPercentage).toBe(95);
    expect(savedGoal?.specialEducatorNotes).toContain('Reading fluency benchmark');
  });

  it('persists new school holidays across cold starts and enforces sessions:manage permission', async () => {
    const dbRows = new Map<string, unknown>();
    const adapter: DomainPersistenceAdapter = {
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    };
    setDomainPersistenceAdapter(adapter);

    const tenantId = 'tenant-dpga-delhi';
    setTestAuthContextOverride({
      userId: 'teacher-2',
      tenantId,
      roleKey: 'teacher',
    });
    const teacherAttempt = await addSchoolHolidayAction({
      name: 'Founder Day',
      category: 'Institutional',
      startDate: '2026-09-10',
      totalDays: 1,
      applicableTo: 'All School',
    });
    expect(teacherAttempt.success).toBe(false);

    setTestAuthContextOverride({
      userId: 'admin-1',
      tenantId,
      roleKey: 'school_admin',
    });
    const adminRes = await addSchoolHolidayAction({
      name: 'Founder Day Celebration',
      category: 'Institutional',
      startDate: '2026-09-10',
      totalDays: 1,
      applicableTo: 'All School',
    });
    expect(adminRes.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getSchoolHolidays(tenantId);
    expect(hydrated.some((h) => h.name === 'Founder Day Celebration')).toBe(true);
  });
});
