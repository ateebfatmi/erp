import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  advanceAtlProjectStageAction,
  createAtlProjectAction,
  createBaglessSessionAction,
  issueBaglessRubricAction,
} from '../innovation-actions';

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

describe('NEP 2020 Bagless Days & Atal Tinkering Lab (ATL) Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists Bagless Day workshops and issued student vocational skill rubrics across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const studentScheduleTry = await createBaglessSessionAction({
      sessionNumber: 7,
      grade: 'Class 7',
      section: 'A',
      scheduledDate: '2026-12-22',
      vocationalCategory: 'pottery_clay',
      craftTitle: 'Terracotta Lantern Wheel Workshop',
      masterArtisanTrainer: 'Shri Ram Prasad Prajapati',
      venueType: 'campus_workshop',
      venueAddress: 'Craft Courtyard',
      safetyGearChecklist: ['Aprons'],
      teacherSupervisor: 'Smt. Kavita Sharma',
    });
    expect(studentScheduleTry.success).toBe(false);

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const created = await createBaglessSessionAction({
      sessionNumber: 7,
      grade: 'Class 7',
      section: 'A',
      scheduledDate: '2026-12-22',
      vocationalCategory: 'pottery_clay',
      craftTitle: 'Terracotta Lantern Wheel Workshop',
      masterArtisanTrainer: 'Shri Ram Prasad Prajapati',
      venueType: 'campus_workshop',
      venueAddress: 'Craft Courtyard',
      safetyGearChecklist: ['Aprons'],
      teacherSupervisor: 'Smt. Kavita Sharma',
    });
    expect(created.success).toBe(true);

    const rubric = await issueBaglessRubricAction({
      studentId: 'DPGA-2026-812',
      studentName: 'Riya Verma',
      grade: 'Class 7',
      section: 'A',
      sessionId: created.created?.id || 'bag-1',
      sessionNumber: 7,
      sessionTitle: 'Terracotta Lantern Wheel Workshop',
      craftCreated: 'Hand-thrown Clay Lamp',
      rubric: {
        manualDexterity: 5,
        toolSafety: 5,
        creativityAndDesign: 5,
        collaboration: 4,
      },
    });
    expect(rubric.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getBaglessDaysState(tenantId);
    expect(
      hydrated.sessions.some((s) => s.craftTitle === 'Terracotta Lantern Wheel Workshop')
    ).toBe(true);
    expect(hydrated.skillLogs.some((l) => l.craftCreated === 'Hand-thrown Clay Lamp')).toBe(true);
  });

  it('allows students to register ATL prototypes and faculty coordinators to advance stage gates', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const proj = await createAtlProjectAction({
      title: 'Solar Soil Moisture Auto-Irrigator',
      theme: 'AGRITECH_AND_FARMING',
      leadStudentId: 'STU-10A-01',
      leadStudentName: 'Aarav Mehta',
      grade: 'Class 10-A',
      teamMembers: ['Aarav Mehta', 'Diya Kapoor'],
      facultyMentorName: 'Mr. Arvind Saxena',
      synopsis: 'ESP32 soil probe with automated solenoid valve.',
      componentsUsed: ['ESP32', 'Soil Sensor'],
      submittedForAtlMarathon: true,
    });
    expect(proj.success).toBe(true);
    const projectId = proj.created?.id || '';

    const studentAdvanceTry = await advanceAtlProjectStageAction(
      projectId,
      'BREADBOARD_PROOF_OF_CONCEPT'
    );
    expect(studentAdvanceTry.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const advanced = await advanceAtlProjectStageAction(
      projectId,
      'BREADBOARD_PROOF_OF_CONCEPT'
    );
    expect(advanced.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getAtlState(tenantId);
    expect(hydrated.projects.find((p) => p.id === projectId)?.stage).toBe(
      'BREADBOARD_PROOF_OF_CONCEPT'
    );
  });
});
