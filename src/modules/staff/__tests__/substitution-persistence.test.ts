import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  applyFacultyLeaveAction,
  decideFacultyLeaveAction,
  runAutomatedSubstitutionAction,
} from '../actions';

function attachMemoryAdapter() {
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
}

describe('Faculty Leave & Automated Substitution Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists teacher leave applications, admin approvals, and automated substitutions across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const leaveRes = await applyFacultyLeaveAction({
      teacherId: 'tch-01',
      teacherName: 'Smt. Ananya Sen',
      leaveType: 'CASUAL_LEAVE',
      startDate: '2026-12-30',
      endDate: '2026-12-31',
      reason: 'Family travel commitment',
    });
    expect(leaveRes.success).toBe(true);
    const createdLeaveId = leaveRes.state?.leaves[0]?.id || '';

    const teacherApproveTry = await decideFacultyLeaveAction(createdLeaveId, 'APPROVED');
    expect(teacherApproveTry.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const approved = await decideFacultyLeaveAction(createdLeaveId, 'APPROVED');
    expect(approved.success).toBe(true);

    const arranged = await runAutomatedSubstitutionAction('tch-01');
    expect(arranged.success).toBe(true);
    expect((arranged.count || 0) > 0).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getSubstitutionState(tenantId);
    const hydratedLeave = hydrated.leaves.find((l) => l.id === createdLeaveId);
    expect(hydratedLeave?.status).toBe('APPROVED');
    expect(hydrated.substitutions.length).toBeGreaterThan(0);
  });
});
