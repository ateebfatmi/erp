'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized, hasRolePermission } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { PtmSlot } from './ptm';
import type { LessonPlan, SyllabusUnit } from './syllabus';
import type { LessonPlan as NepLessonPlan } from './lesson-plan';
import type { TeacherDiaryEntry } from './teacher-diary';

export async function bookPtmSlotAction(payload: {
  slotId: string;
  studentId: string;
  studentName: string;
  parentName: string;
  studentRollNo: string;
  discussionNotes?: string;
}): Promise<{ success: boolean; slots?: PtmSlot[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const slots = await repository.reservePtmSlot(auth.tenantId, payload.slotId, {
      studentId: payload.studentId,
      studentName: payload.studentName,
      parentName: payload.parentName.trim() || 'Parent Guardian',
      studentRollNo: payload.studentRollNo,
      discussionNotes: payload.discussionNotes,
    });

    revalidatePath('/portal/parent/ptm');
    revalidatePath('/portal/teacher/ptm');
    return { success: true, slots };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to book PTM slot.',
    };
  }
}

export async function cancelPtmSlotAction(slotId: string): Promise<{
  success: boolean;
  slots?: PtmSlot[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const slots = await repository.releasePtmSlot(auth.tenantId, slotId);

    revalidatePath('/portal/parent/ptm');
    revalidatePath('/portal/teacher/ptm');
    return { success: true, slots };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to cancel PTM slot.',
    };
  }
}

export async function incrementSyllabusPeriodAction(unitId: string): Promise<{
  success: boolean;
  units?: SyllabusUnit[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'attendance:mark');
    const res = await repository.incrementSyllabusPeriod(auth.tenantId, unitId);
    revalidatePath('/portal/admin/syllabus');
    revalidatePath('/portal/teacher/syllabus');
    return { success: true, units: res.units };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to log instructional period.',
    };
  }
}

export async function createLessonPlanAction(payload: {
  unitId: string;
  topic: string;
  plannedDate: string;
  learningObjectives: string;
  pedagogicalApproach?: string;
  teachingAids?: string;
  role: 'teacher' | 'admin';
}): Promise<{
  success: boolean;
  plan?: LessonPlan;
  lessonPlans?: LessonPlan[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'attendance:mark');
    if (!payload.topic.trim() || !payload.learningObjectives.trim()) {
      return { success: false, error: 'Topic and learning objectives are required.' };
    }
    const isAdminReviewer = ['school_admin', 'principal', 'platform_super_admin'].includes(
      auth.roleKey
    );
    const res = await repository.createLessonPlanRecord(auth.tenantId, {
      unitId: payload.unitId,
      topic: payload.topic.trim(),
      plannedDate: payload.plannedDate,
      learningObjectives: payload.learningObjectives.trim(),
      pedagogicalApproach:
        payload.pedagogicalApproach?.trim() || 'NEP 2020 Experiential & Competency-based discussion',
      teachingAids:
        payload.teachingAids?.trim() || 'Textbook, NCERT Exemplar & Smart Classroom display',
      status: isAdminReviewer ? 'APPROVED' : 'DRAFT',
    });
    revalidatePath('/portal/admin/syllabus');
    revalidatePath('/portal/teacher/syllabus');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save lesson plan.',
    };
  }
}

export async function approveLessonPlanAction(planId: string): Promise<{
  success: boolean;
  lessonPlans?: LessonPlan[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'classes:manage');
    const res = await repository.approveLessonPlanRecord(auth.tenantId, planId);
    revalidatePath('/portal/admin/syllabus');
    revalidatePath('/portal/teacher/syllabus');
    return { success: true, lessonPlans: res.lessonPlans };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to approve lesson plan.',
    };
  }
}

export async function acknowledgeParentHomeworkAction(
  childId: string,
  homeworkId?: string
): Promise<{
  success: boolean;
  signedAt?: string | null;
  acknowledgedIds?: string[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const state = await repository.acknowledgeParentHomework(
      auth.tenantId,
      childId || 'enr-aarav',
      homeworkId
    );
    revalidatePath('/portal/parent/homework');
    return { success: true, ...state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record guardian homework sign-off.',
    };
  }
}

export async function saveSchoolSettingsAction(patch: {
  schoolName?: string;
  affiliation?: string;
  affiliationNo?: string;
  schoolCode?: string;
  email?: string;
  phone?: string;
  address?: string;
  principalName?: string;
  motto?: string;
  lastRolloverSummary?: import('./promotion').SessionRolloverSummary | null;
}) {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'tenant:manage');
    const settings = await repository.saveSchoolSettings(auth.tenantId, patch);
    revalidatePath('/portal/admin/settings');
    return { success: true as const, settings };
  } catch (err: unknown) {
    return {
      success: false as const,
      error: err instanceof Error ? err.message : 'Unable to save school settings.',
    };
  }
}

export async function addTeacherDiaryEntryAction(payload: {
  teacherName: string;
  weekNumber: number;
  date: string;
  periodNo: number;
  classGrade: number;
  section: string;
  subject: string;
  topicTaught: string;
  pedagogicalAid?: string;
  homeworkAssigned?: string;
  remedialNotes?: string;
}): Promise<{
  success: boolean;
  created?: TeacherDiaryEntry;
  entries?: TeacherDiaryEntry[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const canLog =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'classes:manage');
    if (!canLog) {
      return { success: false, error: 'Only faculty or admins can log Teacher Diary entries.' };
    }
    if (!payload.topicTaught.trim()) {
      return { success: false, error: 'Topic taught is required for the teaching diary.' };
    }

    const res = await repository.addTeacherDiaryEntry(auth.tenantId, {
      teacherId: auth.userId || 'emp-002',
      teacherName: payload.teacherName.trim() || 'Mrs. Sunita Deshmukh',
      weekNumber: Number(payload.weekNumber) || 32,
      date: payload.date,
      periodNo: Math.min(8, Math.max(1, Number(payload.periodNo) || 1)),
      classGrade: Math.min(12, Math.max(1, Number(payload.classGrade) || 10)),
      section: payload.section.trim() || 'A',
      subject: payload.subject.trim() || 'Mathematics',
      topicTaught: payload.topicTaught.trim(),
      pedagogicalAid:
        payload.pedagogicalAid?.trim() || 'Textbook, blackboard diagrams & smart classroom display',
      homeworkAssigned:
        payload.homeworkAssigned?.trim() || 'Complete exercise practice questions',
      remedialNotes:
        payload.remedialNotes?.trim() || 'Addressed individual student doubts post-lecture',
    });

    try {
      revalidatePath('/portal/teacher/diary');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, created: res.created, entries: res.entries };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save teacher diary entry.',
    };
  }
}

export async function verifyTeacherDiaryWeekAction(
  weekNumber: number,
  supervisorRemarks: string
): Promise<{ success: boolean; entries?: TeacherDiaryEntry[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:promote');
    const entries = await repository.verifyTeacherDiaryWeek(
      auth.tenantId,
      weekNumber,
      supervisorRemarks.trim() || 'Verified by Principal Office.'
    );
    try {
      revalidatePath('/portal/teacher/diary');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, entries };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to verify weekly teaching diary.',
    };
  }
}

function safeRevalidateLessonPlanPaths() {
  try {
    revalidatePath('/portal/teacher/lesson-plans');
    revalidatePath('/portal/admin/academics/lesson-plans');
  } catch {
    // Safe no-op in tests
  }
}

export async function createNepLessonPlanAction(
  payload: Omit<NepLessonPlan, 'id' | 'code' | 'status' | 'submittedDate'>
): Promise<{
  success: boolean;
  created?: NepLessonPlan;
  plans?: NepLessonPlan[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const canAuthor =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'classes:manage');
    if (!canAuthor) {
      return { success: false, error: 'Only faculty or academic heads can create lesson plans.' };
    }
    if (!payload.chapterName.trim()) {
      return { success: false, error: 'Chapter name is required.' };
    }
    const res = await repository.createNepLessonPlan(auth.tenantId, {
      ...payload,
      chapterName: payload.chapterName.trim(),
      teacherId: auth.userId || payload.teacherId,
    });
    safeRevalidateLessonPlanPaths();
    return { success: true, created: res.created, plans: res.plans };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to create NEP lesson plan.',
    };
  }
}

export async function submitNepLessonPlanAction(
  planId: string
): Promise<{ success: boolean; plans?: NepLessonPlan[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const canAuthor =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'classes:manage');
    if (!canAuthor) {
      return { success: false, error: 'Only faculty or academic heads can submit lesson plans.' };
    }
    const plans = await repository.submitNepLessonPlan(auth.tenantId, planId);
    safeRevalidateLessonPlanPaths();
    return { success: true, plans };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit lesson plan for approval.',
    };
  }
}

export async function reviewNepLessonPlanAction(payload: {
  planId: string;
  decision: 'approved' | 'revision_requested';
  reviewerName?: string;
  remarks: string;
}): Promise<{ success: boolean; plans?: NepLessonPlan[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'classes:manage');
    const plans = await repository.reviewNepLessonPlan(auth.tenantId, {
      planId: payload.planId,
      decision: payload.decision,
      reviewerName: payload.reviewerName?.trim() || 'Dr. Rajeshwar Sharma (HOD Academics)',
      remarks: payload.remarks,
    });
    safeRevalidateLessonPlanPaths();
    return { success: true, plans };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to review lesson plan.',
    };
  }
}
