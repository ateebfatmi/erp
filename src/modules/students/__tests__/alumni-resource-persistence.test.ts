import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  bookAlumniMentorshipAction,
  createTherapySessionAction,
  registerAlumniProfileAction,
  toggleResourceEquipmentAction,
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

describe('Cross-Portal Alumni Registry & Inclusive Resource Room Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('registers an alumni mentor as admin and immediately allows students to book mentorship with them', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const reg = await registerAlumniProfileAction({
      admissionNo: 'DPGA/2018/0201',
      name: 'Riya Chatterjee',
      passingYear: 2020,
      boardRollNo: 'CBSE-2130-9910',
      stream: 'SCIENCE',
      higherEducation: 'B.Tech CSE, IIIT Hyderabad',
      currentProfession: 'Systems Engineer',
      location: 'Bengaluru',
      email: 'riya.c@alumni.dpga.edu.in',
      phone: '+91 98111 77889',
      mentorshipOffered: true,
      domain: 'ENGINEERING_TECH',
      availableSlots: ['Sunday 11:00 AM IST'],
    });
    expect(reg.success).toBe(true);
    const createdMentorId = reg.created?.id || '';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const booked = await bookAlumniMentorshipAction({
      mentorId: createdMentorId,
      studentAdmissionNo: 'DPGA/2021/1042',
      studentName: 'Aarav Mehta',
      studentGrade: 'Class 10-A',
      statementOfPurpose: 'Looking for systems programming mentorship and Olympiad guidance.',
      preferredSlot: 'Sunday 11:00 AM IST',
    });
    expect(booked.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const [workspace, sessions] = await Promise.all([
      repository.getAlumniWorkspace(tenantId),
      repository.getAlumniMentorshipSessions(tenantId),
    ]);
    expect(workspace.alumni.some((a) => a.id === createdMentorId)).toBe(true);
    expect(sessions.some((s) => s.alumniId === createdMentorId)).toBe(true);
  });

  it('persists Inclusive Resource Room sensory equipment checkouts and specialist therapy sessions', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'parent-1', tenantId, roleKey: 'parent' });
    const blocked = await createTherapySessionAction({
      studentId: 'CWSN-1',
      studentName: 'Devansh',
      grade: 'Class 4-B',
      specialistId: 'SPEC-01',
      specialistName: 'Dr. Kavita',
      specialistRole: 'OCCUPATIONAL_THERAPIST',
      therapyType: 'SENSORY_INTEGRATION',
      durationMinutes: 45,
      arousalStateBefore: 'HYPER_AROUSED_RESTLESS',
      arousalStateAfter: 'OPTIMAL_ENGAGED',
      sensoryToolsUsed: ['Weighted Blanket'],
      clinicalObservations: 'Calmed well.',
      nextStepsForClassroomTeacher: 'Offer sensory breaks.',
    });
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const therapy = await createTherapySessionAction({
      studentId: 'CWSN-2024-002',
      studentName: 'Devansh Kulkarni',
      grade: 'Class 4-B',
      specialistId: 'SPEC-01',
      specialistName: 'Ms. Meera Nair',
      specialistRole: 'OCCUPATIONAL_THERAPIST',
      therapyType: 'SENSORY_INTEGRATION',
      durationMinutes: 45,
      arousalStateBefore: 'HYPER_AROUSED_RESTLESS',
      arousalStateAfter: 'OPTIMAL_ENGAGED',
      sensoryToolsUsed: ['Calming Pod'],
      clinicalObservations: 'Improved sustained attention for 20 mins.',
      nextStepsForClassroomTeacher: 'Allow brief movement breaks.',
    });
    expect(therapy.success).toBe(true);

    const availableEquip = therapy.state?.equipment.find((e) => e.status === 'AVAILABLE');
    expect(availableEquip).toBeDefined();
    const equipId = availableEquip?.id || '';
    const checkedOut = await toggleResourceEquipmentAction(equipId, 'CWSN-2024-002', 'Devansh Kulkarni');
    expect(checkedOut.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getResourceRoomState(tenantId);
    expect(
      hydrated.sessions.some((s) => s.clinicalObservations.includes('Improved sustained attention'))
    ).toBe(true);
    expect(
      hydrated.equipment.find((e) => e.id === equipId)?.assignedStudentId
    ).toBe('CWSN-2024-002');
  });
});
