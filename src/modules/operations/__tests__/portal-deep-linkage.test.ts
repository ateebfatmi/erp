import { describe, it, expect } from 'vitest';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import {
  parseNumericGrade,
  resolveParentChildContext,
  withChildId,
} from '@/lib/portal/parent-context';
import { resolvePortalRoleFromPath } from '@/lib/portal/role';
import { resolveEnrollmentByIdentifier } from '@/lib/portal/enrollment-lookup';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { repository } from '@/lib/database/repository';

// 1. Certificate Issuance & Request Logic
interface CertificateRequestPayload {
  studentName: string;
  admissionNo: string;
  type: string;
  purpose: string;
  urgency: 'Normal (3-5 Days)' | 'Urgent (24 Hours)';
}

function createCertificateRequest(payload: CertificateRequestPayload, seq: number): {
  requestRef: string;
  slaDays: number;
  status: string;
} {
  const requestRef = `REQ-CERT-2026-${String(seq).padStart(4, '0')}`;
  const slaDays = payload.urgency === 'Urgent (24 Hours)' ? 1 : 4;
  return {
    requestRef,
    slaDays,
    status: 'Pending Admin Review',
  };
}

// 2. Parent Homework Analytics
interface HomeworkTask {
  id: string;
  status: 'pending' | 'submitted' | 'evaluated';
  maxMarks: number;
  marksObtained?: number;
}

function calculateHomeworkKPIs(tasks: HomeworkTask[]): {
  completionRate: number;
  pendingCount: number;
  averageScorePercent: number;
} {
  const total = tasks.length;
  if (total === 0) return { completionRate: 0, pendingCount: 0, averageScorePercent: 0 };

  const submittedOrEvaluated = tasks.filter((t) => t.status === 'submitted' || t.status === 'evaluated').length;
  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const completionRate = Math.round((submittedOrEvaluated / total) * 100);

  const evaluatedTasks = tasks.filter((t) => t.status === 'evaluated' && t.marksObtained !== undefined);
  const totalObtained = evaluatedTasks.reduce((acc, t) => acc + (t.marksObtained || 0), 0);
  const totalMax = evaluatedTasks.reduce((acc, t) => acc + t.maxMarks, 0);

  const averageScorePercent = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;

  return { completionRate, pendingCount, averageScorePercent };
}

// 3. Demo Scenario Presets Validation
interface ScenarioMetric {
  label: string;
  value: string;
}

function validatePresetCompleteness(metrics: ScenarioMetric[]): boolean {
  return metrics.length >= 4 && metrics.every((m) => m.label.length > 0 && m.value.length > 0);
}

describe('Student & Parent Deep Linkage and Demo Suite', () => {
  describe('Certificate Application & Verification', () => {
    it('generates a sequential request reference and sets SLA based on urgency', () => {
      const urgentReq = createCertificateRequest(
        {
          studentName: 'Aarav Mehta',
          admissionNo: 'ADM-2022-0492',
          type: 'Bonafide Student Certificate',
          purpose: 'Passport Application',
          urgency: 'Urgent (24 Hours)',
        },
        42
      );

      expect(urgentReq.requestRef).toBe('REQ-CERT-2026-0042');
      expect(urgentReq.slaDays).toBe(1);
      expect(urgentReq.status).toBe('Pending Admin Review');

      const normalReq = createCertificateRequest(
        {
          studentName: 'Aarav Mehta',
          admissionNo: 'ADM-2022-0492',
          type: 'Character Certificate',
          purpose: 'Higher Education Admission',
          urgency: 'Normal (3-5 Days)',
        },
        43
      );

      expect(normalReq.requestRef).toBe('REQ-CERT-2026-0043');
      expect(normalReq.slaDays).toBe(4);
    });
  });

  describe('Parent Homework Tracking & Guardian KPI Analytics', () => {
    const sampleTasks: HomeworkTask[] = [
      { id: '1', status: 'evaluated', maxMarks: 25, marksObtained: 23 },
      { id: '2', status: 'evaluated', maxMarks: 20, marksObtained: 19 },
      { id: '3', status: 'submitted', maxMarks: 15 },
      { id: '4', status: 'pending', maxMarks: 30 },
    ];

    it('calculates completion rate and pending task counts accurately', () => {
      const kpis = calculateHomeworkKPIs(sampleTasks);
      expect(kpis.completionRate).toBe(75); // 3 out of 4 completed/submitted
      expect(kpis.pendingCount).toBe(1);
    });

    it('calculates average formative score percentage from evaluated tasks', () => {
      const kpis = calculateHomeworkKPIs(sampleTasks);
      // Evaluated marks: (23 + 19) / (25 + 20) = 42 / 45 = 93.3% -> 93%
      expect(kpis.averageScorePercent).toBe(93);
    });
  });

  describe('Interactive Demo Scenario Pre-Loader', () => {
    it('validates that each demo scenario has at least 4 well-formed metrics', () => {
      const metrics: ScenarioMetric[] = [
        { label: 'Active Students', value: '500' },
        { label: 'Faculty & Staff', value: '42' },
        { label: 'Fee Collection', value: '96.4%' },
        { label: 'Instruction Days', value: '224 Days' },
      ];

      expect(validatePresetCompleteness(metrics)).toBe(true);

      const invalidMetrics: ScenarioMetric[] = [
        { label: 'Students', value: '100' },
        { label: '', value: '20' },
      ];

      expect(validatePresetCompleteness(invalidMetrics)).toBe(false);
    });
  });

  describe('Multi-Child Parent Context Resolution', () => {
    it('parses CBSE class strings into numeric grades and preserves childId links', () => {
      expect(parseNumericGrade('Class 10')).toBe(10);
      expect(parseNumericGrade('Grade 8')).toBe(8);
      expect(parseNumericGrade(undefined)).toBe(10);
      expect(withChildId('/portal/parent/fees', 'enr-ananya')).toBe(
        '/portal/parent/fees?childId=enr-ananya'
      );
      expect(withChildId('/portal/parent/fees')).toBe('/portal/parent/fees');
    });

    it('resolves requested childId or falls back cleanly to first enrollment', async () => {
      const defaultCtx = await resolveParentChildContext(MOCK_TENANT.id);
      expect(defaultCtx.enrollments.length).toBeGreaterThan(1);
      expect(defaultCtx.child?.id).toBe(defaultCtx.enrollments[0].id);

      const secondChild = defaultCtx.enrollments[1];
      const targetedCtx = await resolveParentChildContext(MOCK_TENANT.id, secondChild.id);
      expect(targetedCtx.child?.id).toBe(secondChild.id);
      expect(targetedCtx.childName).toBe(secondChild.student?.full_name);
    });

    it('resolves sidebar and header portal role directly from active pathname', () => {
      expect(resolvePortalRoleFromPath('/portal/parent/fees', 'school_admin')).toBe('parent');
      expect(resolvePortalRoleFromPath('/portal/teacher/marks', 'school_admin')).toBe('teacher');
      expect(resolvePortalRoleFromPath('/portal/student/store', 'school_admin')).toBe('student');
      expect(resolvePortalRoleFromPath('/platform/tenants', 'school_admin')).toBe('platform_super_admin');
      expect(resolvePortalRoleFromPath('/portal/admin/fees', 'school_admin')).toBe('school_admin');
    });

    it('resolves enrollment by encoded admission number and active teacher faculty profile', async () => {
      const { match } = await resolveEnrollmentByIdentifier(
        MOCK_TENANT.id,
        encodeURIComponent('DPGA/2021/1055')
      );
      expect(match?.id).toBe('enr-diya');
      expect(match?.student?.full_name).toBe('Diya Kapoor');

      const faculty = await resolveActiveFaculty(MOCK_TENANT.id);
      expect(faculty?.id).toBe('emp-002');
      expect(faculty?.full_name).toBe('Mrs. Sunita Deshmukh');
    });

    it('persists exam marks and attendance updates across repository reads', async () => {
      const saveRes = await repository.saveExamMarks(MOCK_TENANT.id, [
        {
          scheduleId: 'sched-mid-mat',
          enrollmentId: 'enr-rohan',
          marksObtained: 77,
          isAbsent: false,
          subjectName: 'Mathematics Standard',
          maxMarks: 80,
        },
      ]);
      expect(saveRes.savedCount).toBe(1);

      const rohanMarks = await repository.getExamMarksByEnrollment(MOCK_TENANT.id, 'enr-rohan');
      const mathMark = rohanMarks.find((m) => m.schedule_id === 'sched-mid-mat');
      expect(mathMark?.marks_obtained).toBe(77);

      await repository.markAttendance(MOCK_TENANT.id, [
        {
          enrollmentId: 'enr-rohan',
          attendanceDate: '2026-12-07',
          status: 'present',
          remarks: 'Cleared medical fitness',
        },
      ]);
      const latestDate = await repository.getLatestAttendanceDate(MOCK_TENANT.id);
      expect(latestDate).toBe('2026-12-07');
      const dayRecords = await repository.getAttendanceByDate(MOCK_TENANT.id, '2026-12-07');
      expect(dayRecords.find((r) => r.enrollment_id === 'enr-rohan')?.status).toBe('present');
    });

    it('persists created homework assignments and student submissions across portals', async () => {
      const created = await repository.createHomeworkAssignment(MOCK_TENANT.id, {
        title: 'Quadratic Equations Practice Set',
        className: 'Class 10-A',
        subject: 'Mathematics',
        dueDate: '2026-12-12',
        maxMarks: 25,
        description: 'Solve Exercise 4.2 problems 1 to 10 in notebook.',
        teacherName: 'Priya Nair',
      });

      expect(created.title).toBe('Quadratic Equations Practice Set');
      expect(created.submitted_count).toBe(0);
      expect(created.submissions_by_enrollment).toEqual({});

      const submitted = await repository.submitStudentHomework(MOCK_TENANT.id, {
        homeworkId: created.id,
        enrollmentId: 'enr-rohan',
        notes: 'Uploaded worked solutions PDF',
      });

      expect(submitted?.submitted_count).toBe(1);
      expect(submitted?.submissions_by_enrollment['enr-rohan']?.status).toBe('submitted');
      expect(submitted?.submissions_by_enrollment['enr-rohan']?.notes).toBe('Uploaded worked solutions PDF');

      const allHomework = await repository.getHomeworkAssignments(MOCK_TENANT.id);
      const reloaded = allHomework.find((item) => item.id === created.id);
      expect(reloaded?.submissions_by_enrollment['enr-rohan']?.status).toBe('submitted');
      expect(reloaded?.teacher_name).toBe('Priya Nair');
    });
  });
});
