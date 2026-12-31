import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  markShwpSessionConductedAction,
  resolveShwpAnonymousQueryAction,
  scheduleShwpSessionAction,
  submitShwpAnonymousQueryAction,
} from '../actions';
import {
  createNepLessonPlanAction,
  reviewNepLessonPlanAction,
} from '@/modules/academics/actions';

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

describe('NEP 2020 Lesson Plans & SHWP Wellness Cross-Portal Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists teacher lesson plan creation and HOD approval across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const created = await createNepLessonPlanAction({
      teacherId: 'teacher-1',
      teacherName: 'Mrs. Sunita Deshmukh',
      subject: 'Mathematics',
      grade: 'Class 10',
      section: 'A',
      chapterName: 'Trigonometric Identities & Heights',
      unitTheme: 'Practical Surveying with Clinometer',
      targetPeriods: 6,
      startDate: '2026-12-05',
      endDate: '2026-12-12',
      learningOutcomes: ['Measure elevation angle using handmade clinometer'],
      bloomLevels: ['understanding', 'applying', 'analyzing'],
      pedagogyStrategies: ['experiential', 'inquiry_discussion'],
      skillsTargeted: ['critical_thinking', 'collaboration'],
      teachingAidsTLM: ['DIY Clinometer', 'NCERT Textbook'],
      experientialActivity: 'Outdoor school flagpole height measurement lab.',
      artSportsIntegrationDetails: 'Scale architectural sketch integration.',
      inclusiveAdaptationsCWSN: 'Large-print protractor & peer buddy.',
      formativeAssessmentMethod: 'exit_ticket',
    });
    expect(created.success).toBe(true);
    const createdId = created.created!.id;

    // Teachers cannot self-approve HOD review
    const selfApprove = await reviewNepLessonPlanAction({
      planId: createdId,
      decision: 'approved',
      remarks: 'Self review',
    });
    expect(selfApprove.success).toBe(false);

    // School Admin / HOD approves
    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const approved = await reviewNepLessonPlanAction({
      planId: createdId,
      decision: 'approved',
      remarks: 'Strong NEP experiential component verified.',
    });
    expect(approved.success).toBe(true);
    expect(approved.plans?.find((p) => p.id === createdId)?.status).toBe('approved');

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getNepLessonPlans(tenantId);
    const persisted = reloaded.find((p) => p.id === createdId);
    expect(persisted?.status).toBe('approved');
    expect(persisted?.reviewerRemarks).toBe('Strong NEP experiential component verified.');
  });

  it('persists student anonymous SHWP queries and counselor interventions across portals', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const blockedSchedule = await scheduleShwpSessionAction({
      module: 'emotional_wellbeing',
      sessionTitle: 'Unauthorized Student Session',
      targetGrade: 'Class 10',
      date: '2026-12-20',
      facilitators: ['Student'],
      pedagogyMode: 'circle_time_discussion',
      studentAttendance: 40,
      reflectionNotes: 'Test',
    });
    expect(blockedSchedule.success).toBe(false);

    const studentAsk = await submitShwpAnonymousQueryAction({
      grade: 'Class 10',
      theme: 'emotional_wellbeing',
      queryText: 'How can we manage sleep schedule before pre-boards?',
    });
    expect(studentAsk.success).toBe(true);
    const queryId = studentAsk.state!.queries[0].id;
    expect(studentAsk.state!.queries[0].status).toBe('pending');

    const blockedResolve = await resolveShwpAnonymousQueryAction({
      queryId,
      counselorResponse: 'Student cannot self-resolve',
      status: 'addressed_in_class',
    });
    expect(blockedResolve.success).toBe(false);

    // Counselor / Admin schedules workshop and resolves query
    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const scheduled = await scheduleShwpSessionAction({
      module: 'emotional_wellbeing',
      sessionTitle: 'Pre-Board Sleep & Stress Hygiene Circle',
      targetGrade: 'Class 10',
      date: '2026-12-18',
      facilitators: ['Smt. Kavita Sharma (HWA)'],
      pedagogyMode: 'circle_time_discussion',
      studentAttendance: 72,
      reflectionNotes: 'Practical breathing & study planner session.',
    });
    expect(scheduled.success).toBe(true);
    const sessionId = scheduled.state!.sessions[0].id;

    const conducted = await markShwpSessionConductedAction(sessionId);
    expect(conducted.success).toBe(true);

    const resolved = await resolveShwpAnonymousQueryAction({
      queryId,
      counselorResponse: 'Dedicated Sleep & Study Balance circle scheduled for Class 10.',
      status: 'addressed_in_class',
    });
    expect(resolved.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getShwpWellnessState(tenantId);
    expect(reloaded.queries.find((q) => q.id === queryId)?.status).toBe('addressed_in_class');
    expect(reloaded.sessions.find((s) => s.id === sessionId)?.status).toBe('conducted');
  });
});
