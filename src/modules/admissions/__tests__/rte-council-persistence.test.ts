import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  confirmRteAdmissionAction,
  executeRteDrawAction,
  verifyRteApplicantAction,
} from '../actions';
import {
  castStudentCouncilVoteAction,
  recordSportsHeatResultAction,
} from '@/modules/activities/actions';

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

describe('Student Council, Sports Meet, and RTE Section 12(1)(c) Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('records Student Council votes, bars duplicate ballots, and survives cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const initial = await repository.getStudentCouncilState(tenantId);
    const baselineVotes =
      initial.candidates.find((c) => c.id === 'can-hb-01')?.votesCount ?? 0;

    const firstVote = await castStudentCouncilVoteAction({
      voterAdmissionNo: 'ADM-2026-901',
      postId: 'HEAD_BOY',
      candidateId: 'can-hb-01',
    });
    expect(firstVote.success).toBe(true);
    expect(
      firstVote.state?.candidates.find((c) => c.id === 'can-hb-01')?.votesCount
    ).toBe(baselineVotes + 1);

    const duplicateVote = await castStudentCouncilVoteAction({
      voterAdmissionNo: 'ADM-2026-901',
      postId: 'HEAD_BOY',
      candidateId: 'can-hb-02',
    });
    expect(duplicateVote.success).toBe(false);
    expect(duplicateVote.error).toContain('Duplicate Vote Barred');

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getStudentCouncilState(tenantId);
    expect(
      reloaded.candidates.find((c) => c.id === 'can-hb-01')?.votesCount
    ).toBe(baselineVotes + 1);
    expect(
      reloaded.ballots.some(
        (b) => b.voterAdmissionNo === 'ADM-2026-901' && b.postId === 'HEAD_BOY'
      )
    ).toBe(true);
  });

  it('certifies Sports Meet heats only for educators/admins and persists House tallies', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const studentTry = await recordSportsHeatResultAction('heat-200m-01', [
      { athleteId: 'ath-g03', finishTimeOrDistance: '25.80s' },
      { athleteId: 'ath-g02', finishTimeOrDistance: '26.10s' },
      { athleteId: 'ath-g01', finishTimeOrDistance: '26.40s' },
      { athleteId: 'ath-g04', finishTimeOrDistance: '26.90s' },
    ]);
    expect(studentTry.success).toBe(false);

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const certified = await recordSportsHeatResultAction('heat-200m-01', [
      { athleteId: 'ath-g03', finishTimeOrDistance: '25.80s' },
      { athleteId: 'ath-g02', finishTimeOrDistance: '26.10s' },
      { athleteId: 'ath-g01', finishTimeOrDistance: '26.40s' },
      { athleteId: 'ath-g04', finishTimeOrDistance: '26.90s' },
    ]);
    expect(certified.success).toBe(true);
    expect(
      certified.state?.heats.find((h) => h.id === 'heat-200m-01')?.status
    ).toBe('COMPLETED');
    // Shivaji (ath-g03 Gold = +5), initial 38 -> 43
    expect(certified.state?.tallies.SHIVAJI.points).toBe(43);

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getSportsMeetState(tenantId);
    expect(
      reloaded.heats.find((h) => h.id === 'heat-200m-01')?.status
    ).toBe('COMPLETED');
    expect(reloaded.tallies.SHIVAJI.points).toBe(43);
  });

  it('enforces RBAC on RTE verification, admission confirmation, and draw of lots', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'parent-1', tenantId, roleKey: 'parent' });
    const blockedVerify = await verifyRteApplicantAction('rte-005');
    const blockedDraw = await executeRteDrawAction(3);
    expect(blockedVerify.success).toBe(false);
    expect(blockedDraw.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const verified = await verifyRteApplicantAction('rte-005');
    expect(verified.success).toBe(true);
    expect(
      verified.applicants?.find((a) => a.id === 'rte-005')?.verificationStatus
    ).toBe('REJECTED_OVER_INCOME');

    const confirmed = await confirmRteAdmissionAction('rte-003');
    expect(confirmed.success).toBe(true);
    expect(
      confirmed.applicants?.find((a) => a.id === 'rte-003')?.allocationStatus
    ).toBe('ADMISSION_CONFIRMED');

    const drawRes = await executeRteDrawAction(3);
    expect(drawRes.success).toBe(true);
    expect(typeof drawRes.allottedCount).toBe('number');

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getRteApplicants(tenantId);
    expect(
      reloaded.find((a) => a.id === 'rte-003')?.allocationStatus
    ).toBe('ADMISSION_CONFIRMED');
  });
});
