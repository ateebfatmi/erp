import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import { INITIAL_HPC_RECORDS } from '../holistic-progress';
import {
  finalizeHpcCardAction,
  updateHpcParentObservationAction,
  updateHpcStudentReflectionAction,
  updateHpcTeacherAnecdotalAction,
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

describe('PARAKH 360° Holistic Progress Card Cross-Portal Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('syncs Student, Parent, and Teacher observations before faculty finalization', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';
    const admNo = INITIAL_HPC_RECORDS[0].admissionNo;

    // Student submits self-reflection
    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const stuRes = await updateHpcStudentReflectionAction({
      admissionNo: admNo,
      studentName: INITIAL_HPC_RECORDS[0].studentName,
      gradeSection: INITIAL_HPC_RECORDS[0].gradeSection,
      favoriteLearningExperience: 'Solar water purifier prototype in ATL lab',
      challengeOvercome: 'Balancing board prep with Robotics nationals',
      personalGoalForNextTerm: 'Master differential calculus applications',
    });
    expect(stuRes.success).toBe(true);

    // Student cannot edit teacher anecdotal notes or finalize HPC
    await expect(
      updateHpcTeacherAnecdotalAction({
        admissionNo: admNo,
        studentName: INITIAL_HPC_RECORDS[0].studentName,
        gradeSection: INITIAL_HPC_RECORDS[0].gradeSection,
        teacherName: 'Student',
        anecdotalNotes: 'Unauthorized',
        overallHolisticSummary: 'Unauthorized',
      })
    ).resolves.toMatchObject({ success: false });
    await expect(finalizeHpcCardAction(admNo)).resolves.toMatchObject({ success: false });

    // Parent logs observation
    setTestAuthContextOverride({ userId: 'parent-1', tenantId, roleKey: 'parent' });
    const parRes = await updateHpcParentObservationAction({
      admissionNo: admNo,
      studentName: INITIAL_HPC_RECORDS[0].studentName,
      gradeSection: INITIAL_HPC_RECORDS[0].gradeSection,
      homeHabitsObservation: 'Consistent reading habit and calm exam routines.',
      hobbiesAndCreativePursuits: 'Tabla & Arduino tinkering',
    });
    expect(parRes.success).toBe(true);

    // Teacher records anecdotal feedback and finalizes 360° HPC
    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const teaRes = await updateHpcTeacherAnecdotalAction({
      admissionNo: admNo,
      studentName: INITIAL_HPC_RECORDS[0].studentName,
      gradeSection: INITIAL_HPC_RECORDS[0].gradeSection,
      teacherName: 'Mrs. Sunita Deshmukh',
      anecdotalNotes: 'Exemplary inquiry mindset and peer leadership during Science Expo.',
      overallHolisticSummary: 'Ready for STEM Honours mentorship.',
    });
    expect(teaRes.success).toBe(true);

    const finalized = await finalizeHpcCardAction(admNo);
    expect(finalized.success).toBe(true);
    expect(finalized.hpc?.status).toBe('FINALIZED');

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getHolisticProgressCard(tenantId, admNo);
    expect(reloaded.status).toBe('FINALIZED');
    expect(reloaded.selfAssessment?.favoriteLearningExperience).toContain('Solar water purifier');
    expect(reloaded.parentObservation?.hobbiesAndCreativePursuits).toBe('Tabla & Arduino tinkering');
    expect(reloaded.teacherAnecdotal?.overallHolisticSummary).toBe('Ready for STEM Honours mentorship.');
  });
});
