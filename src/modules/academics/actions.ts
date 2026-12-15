'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { PtmSlot } from './ptm';
import type { LessonPlan, SyllabusUnit } from './syllabus';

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
