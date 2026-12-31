'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized, hasRolePermission } from '@/lib/permissions/evaluator';
import {
  repository,
  type PortalAtlState,
  type PortalBaglessDaysState,
} from '@/lib/database/repository';
import type { BaglessDaySession, StudentSkillLog } from './bagless-days';
import type {
  AtlEquipmentItem,
  AtlProject,
  MentorOfChangeSession,
  PrototypeStage,
} from './atal-tinkering-lab';
import type {
  CounselingSession,
  EntranceMockScore,
  RIASECDimension,
  StudentCounselingProfile,
  UniversityApplication,
} from './career-counseling';

function isEducatorOrAdmin(roleKey: string): boolean {
  return (
    hasRolePermission(roleKey, 'classes:manage') ||
    hasRolePermission(roleKey, 'attendance:mark') ||
    hasRolePermission(roleKey, 'announcements:broadcast')
  );
}

function safeRevalidateInnovation() {
  try {
    revalidatePath('/portal/admin/academics/bagless-days');
    revalidatePath('/portal/student/bagless-days');
    revalidatePath('/portal/admin/academics/atl');
    revalidatePath('/portal/student/atl');
    revalidatePath('/portal/admin/academics/career-guidance');
    revalidatePath('/portal/student/career');
  } catch {
    // Safe no-op in tests
  }
}

export async function createBaglessSessionAction(
  payload: Omit<
    BaglessDaySession,
    'id' | 'enrolledCount' | 'attendedCount' | 'status' | 'reflectionSubmissionCount'
  >
): Promise<{
  success: boolean;
  created?: BaglessDaySession;
  state?: PortalBaglessDaysState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or admins can schedule Bagless Day sessions.' };
    }
    if (!payload.craftTitle.trim() || !payload.masterArtisanTrainer.trim()) {
      return { success: false, error: 'Workshop title and master artisan trainer are required.' };
    }
    const res = await repository.createBaglessSession(auth.tenantId, payload);
    safeRevalidateInnovation();
    return { success: true, created: res.created, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to schedule Bagless Day workshop.',
    };
  }
}

export async function completeBaglessSessionAction(
  sessionId: string
): Promise<{ success: boolean; state?: PortalBaglessDaysState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or admins can mark Bagless Day completion.' };
    }
    const state = await repository.completeBaglessSession(auth.tenantId, sessionId);
    safeRevalidateInnovation();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to complete Bagless Day session.',
    };
  }
}

export async function issueBaglessRubricAction(payload: {
  studentId: string;
  studentName: string;
  grade: string;
  section: string;
  sessionId: string;
  sessionNumber: number;
  sessionTitle: string;
  craftCreated: string;
  rubric: {
    manualDexterity: number;
    toolSafety: number;
    creativityAndDesign: number;
    collaboration: number;
  };
}): Promise<{
  success: boolean;
  created?: StudentSkillLog;
  state?: PortalBaglessDaysState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or admins can issue vocational rubrics.' };
    }
    if (!payload.studentName.trim() || !payload.craftCreated.trim()) {
      return { success: false, error: 'Student name and craft artifact title are required.' };
    }
    const res = await repository.issueBaglessRubric(auth.tenantId, payload);
    safeRevalidateInnovation();
    return { success: true, created: res.created, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to issue vocational rubric.',
    };
  }
}

export async function createAtlProjectAction(
  payload: Omit<
    AtlProject,
    'id' | 'stage' | 'patentOrIpPotential' | 'lastUpdatedDate' | 'mentorFeedback'
  >
): Promise<{
  success: boolean;
  created?: AtlProject;
  state?: PortalAtlState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!payload.title.trim()) {
      return { success: false, error: 'Prototype project title is mandatory.' };
    }
    const res = await repository.createAtlProject(auth.tenantId, payload);
    safeRevalidateInnovation();
    return { success: true, created: res.created, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to register ATL prototype.',
    };
  }
}

export async function advanceAtlProjectStageAction(
  projectId: string,
  nextStage: PrototypeStage
): Promise<{ success: boolean; state?: PortalAtlState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty mentors can advance ATL stage gates.' };
    }
    const state = await repository.advanceAtlProjectStage(auth.tenantId, projectId, nextStage);
    safeRevalidateInnovation();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to advance ATL project stage.',
    };
  }
}

export async function createAtlEquipmentAction(
  payload: Omit<AtlEquipmentItem, 'id' | 'status'>
): Promise<{ success: boolean; state?: PortalAtlState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty lab coordinators can add ATL kits.' };
    }
    const state = await repository.createAtlEquipment(auth.tenantId, payload);
    safeRevalidateInnovation();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to add ATL equipment kit.',
    };
  }
}

export async function createAtlMocSessionAction(
  payload: Omit<MentorOfChangeSession, 'id' | 'sessionDate'>
): Promise<{ success: boolean; state?: PortalAtlState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty lab coordinators can log Mentor of Change sessions.' };
    }
    const state = await repository.createAtlMocSession(auth.tenantId, payload);
    safeRevalidateInnovation();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record Mentor of Change session.',
    };
  }
}

export async function updateCareerRiasecAction(
  studentId: string,
  dimension: RIASECDimension,
  value: number
): Promise<{ success: boolean; students?: StudentCounselingProfile[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const students = await repository.updateCareerStudentRiasec(
      auth.tenantId,
      studentId,
      dimension,
      value
    );
    safeRevalidateInnovation();
    return { success: true, students };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save RIASEC profile score.',
    };
  }
}

export async function toggleCareerChecklistAction(
  studentId: string,
  appId: string,
  field:
    | 'sopDrafted'
    | 'lorRequested'
    | 'lorReceived'
    | 'entranceScoreUploaded'
    | 'applicationFeePaid'
): Promise<{ success: boolean; students?: StudentCounselingProfile[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const students = await repository.toggleCareerAppChecklist(
      auth.tenantId,
      studentId,
      appId,
      field
    );
    safeRevalidateInnovation();
    return { success: true, students };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update application checklist.',
    };
  }
}

export async function addCareerMockScoreAction(
  studentId: string,
  score: Omit<EntranceMockScore, 'id' | 'studentId'>
): Promise<{ success: boolean; students?: StudentCounselingProfile[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const students = await repository.addCareerMockScore(auth.tenantId, studentId, score);
    safeRevalidateInnovation();
    return { success: true, students };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record entrance mock test score.',
    };
  }
}

export async function addCareerUniversityAppAction(
  studentId: string,
  app: Omit<
    UniversityApplication,
    | 'id'
    | 'studentId'
    | 'sopDrafted'
    | 'lorRequested'
    | 'lorReceived'
    | 'entranceScoreUploaded'
    | 'applicationFeePaid'
    | 'submissionStatus'
  >
): Promise<{ success: boolean; students?: StudentCounselingProfile[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!app.universityName.trim() || !app.courseTitle.trim()) {
      return { success: false, error: 'University name and degree program are mandatory.' };
    }
    const students = await repository.addCareerUniversityApp(auth.tenantId, studentId, app);
    safeRevalidateInnovation();
    return { success: true, students };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to add university application.',
    };
  }
}

export async function addCareerCounselingSessionAction(
  studentId: string,
  session: Omit<CounselingSession, 'id' | 'studentId' | 'sessionDate' | 'status'>
): Promise<{ success: boolean; students?: StudentCounselingProfile[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or career counselors can log counseling sessions.' };
    }
    const students = await repository.addCareerCounselingSession(auth.tenantId, studentId, session);
    safeRevalidateInnovation();
    return { success: true, students };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to log counseling session.',
    };
  }
}
