import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  approveBoardLocCandidateAction,
  fixBoardLocMathConflictAction,
  updateBoardLocCredentialsAction,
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

describe('CBSE Board LOC Pariksha Sangam Persistence & RBAC', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists subject conflict resolution, credential updates, and Principal sealing across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    // Student cannot edit LOC records
    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const blockedStudent = await fixBoardLocMathConflictAction('loc-103');
    expect(blockedStudent.success).toBe(false);

    // Find an errored candidate or fix loc-103 as teacher
    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const initial = await repository.getBoardLocCandidates(tenantId);
    const erroredCandidate = initial.find((c) => c.validationStatus === 'data_error') ?? initial[0];

    const fixed = await fixBoardLocMathConflictAction(erroredCandidate.id);
    expect(fixed.success).toBe(true);
    const resolved = fixed.candidates?.find((c) => c.id === erroredCandidate.id);
    expect(resolved?.validationStatus).toBe('verified');

    const credUpdated = await updateBoardLocCredentialsAction({
      candidateId: erroredCandidate.id,
      udisePEN: '21300459999',
      aadharNumber: '887766554433',
    });
    expect(credUpdated.success).toBe(true);

    // Teacher lacks exams:publish permission required for Principal Seal
    const teacherSeal = await approveBoardLocCandidateAction(erroredCandidate.id);
    expect(teacherSeal.success).toBe(false);

    // Principal seals candidate LOC record
    setTestAuthContextOverride({ userId: 'principal-1', tenantId, roleKey: 'principal' });
    const sealed = await approveBoardLocCandidateAction(erroredCandidate.id);
    expect(sealed.success).toBe(true);
    expect(
      sealed.candidates?.find((c) => c.id === erroredCandidate.id)?.validationStatus
    ).toBe('approved_by_principal');

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getBoardLocCandidates(tenantId);
    const persisted = reloaded.find((c) => c.id === erroredCandidate.id);
    expect(persisted?.udisePEN).toBe('21300459999');
    expect(persisted?.validationStatus).toBe('approved_by_principal');
  });
});
