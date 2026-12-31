'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized, hasRolePermission } from '@/lib/permissions/evaluator';
import type { BankQuestion, CognitiveLevel, QuestionType } from './question-bank';
import type { CbtEvaluationResult } from './cbt-engine';
import type { LOCCandidate } from './board-loc';
import type { HolisticProgressCard } from './holistic-progress';

export async function saveExamMarksAction(payload: {
  scheduleId: string;
  subjectName: string;
  maxMarks?: number;
  entries: Array<{
    enrollmentId: string;
    marksObtained: number;
    isAbsent?: boolean;
    remarks?: string;
  }>;
}) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'exams:enter_marks');

  const result = await repository.saveExamMarks(
    auth.tenantId,
    payload.entries.map((entry) => ({
      scheduleId: payload.scheduleId,
      enrollmentId: entry.enrollmentId,
      marksObtained: entry.marksObtained,
      isAbsent: entry.isAbsent,
      remarks: entry.remarks,
      subjectName: payload.subjectName,
      maxMarks: payload.maxMarks ?? 80,
    }))
  );

  revalidatePath('/portal/teacher/marks');
  revalidatePath('/portal/parent');
  revalidatePath('/portal/parent/reports');
  revalidatePath('/portal/student');
  revalidatePath('/portal/student/results');

  return { success: true, savedCount: result.savedCount };
}

export async function addBankQuestionAction(payload: {
  chapter: string;
  questionType: QuestionType;
  cognitiveLevel: CognitiveLevel;
  questionText: string;
  answerScheme: string;
  marks: number;
}): Promise<{
  success: boolean;
  created?: BankQuestion;
  questions?: BankQuestion[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:enter_marks');
    if (!payload.questionText.trim() || !payload.answerScheme.trim()) {
      return { success: false, error: 'Question stem and marking scheme are required.' };
    }
    const res = await repository.addBankQuestion(auth.tenantId, payload);
    revalidatePath('/portal/teacher/question-bank');
    revalidatePath('/portal/admin/exams/question-bank');
    revalidatePath('/portal/admin/exams');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save question to bank.',
    };
  }
}

export async function submitCbtExamAction(
  studentKey: string,
  answers: Record<string, string>
): Promise<{ success: boolean; result?: CbtEvaluationResult; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const result = await repository.submitCbtAttempt(auth.tenantId, studentKey, answers);
    revalidatePath('/portal/student/homework');
    return { success: true, result };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to evaluate CBT attempt.',
    };
  }
}

function safeRevalidateLocPaths() {
  try {
    revalidatePath('/portal/admin/exams');
    revalidatePath('/portal/admin/exams/loc');
  } catch {
    // Safe no-op in tests
  }
}

export async function updateBoardLocCredentialsAction(payload: {
  candidateId: string;
  udisePEN: string;
  aadharNumber: string;
}): Promise<{ success: boolean; candidates?: LOCCandidate[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const canEdit =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'exams:publish');
    if (!canEdit) {
      return { success: false, error: 'Only faculty coordinators or administrators can edit LOC records.' };
    }
    const candidates = await repository.updateBoardLocCredentials(
      auth.tenantId,
      payload.candidateId,
      payload.udisePEN,
      payload.aadharNumber
    );
    safeRevalidateLocPaths();
    return { success: true, candidates };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update LOC identity credentials.',
    };
  }
}

export async function toggleBoardLocVerificationAction(payload: {
  candidateId: string;
  field: 'photoWithDateVerified' | 'signatureVerified';
}): Promise<{ success: boolean; candidates?: LOCCandidate[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const canEdit =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'exams:publish');
    if (!canEdit) {
      return { success: false, error: 'Only faculty coordinators or administrators can verify candidate biometrics.' };
    }
    const candidates = await repository.toggleBoardLocVerification(
      auth.tenantId,
      payload.candidateId,
      payload.field
    );
    safeRevalidateLocPaths();
    return { success: true, candidates };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update verification flag.',
    };
  }
}

export async function fixBoardLocMathConflictAction(
  candidateId: string
): Promise<{ success: boolean; candidates?: LOCCandidate[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const canEdit =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'exams:publish');
    if (!canEdit) {
      return { success: false, error: 'Only faculty coordinators or administrators can resolve subject conflicts.' };
    }
    const candidates = await repository.fixBoardLocMathConflict(auth.tenantId, candidateId);
    safeRevalidateLocPaths();
    return { success: true, candidates };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to resolve subject conflict.',
    };
  }
}

export async function approveBoardLocCandidateAction(
  candidateId: string
): Promise<{ success: boolean; candidates?: LOCCandidate[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:publish');
    const candidates = await repository.approveBoardLocCandidate(auth.tenantId, candidateId);
    safeRevalidateLocPaths();
    return { success: true, candidates };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Only the Principal or School Admin may approve and seal Board LOC records.',
    };
  }
}

function safeRevalidateHpcPaths() {
  try {
    revalidatePath('/portal/student/hpc');
    revalidatePath('/portal/teacher/hpc');
    revalidatePath('/portal/admin/exams');
    revalidatePath('/portal/admin/exams/hpc');
  } catch {
    // Safe no-op in tests
  }
}

export async function updateHpcTeacherAnecdotalAction(payload: {
  admissionNo: string;
  studentName: string;
  gradeSection: string;
  teacherName: string;
  anecdotalNotes: string;
  overallHolisticSummary: string;
}): Promise<{ success: boolean; hpc?: HolisticProgressCard; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const canEdit =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'exams:publish');
    if (!canEdit) {
      return { success: false, error: 'Only faculty or administrators can record teacher anecdotal notes.' };
    }
    const hpc = await repository.updateHpcTeacherAnecdotal(auth.tenantId, payload.admissionNo, payload);
    safeRevalidateHpcPaths();
    return { success: true, hpc };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save teacher anecdotal observation.',
    };
  }
}

export async function updateHpcStudentReflectionAction(payload: {
  admissionNo: string;
  studentName: string;
  gradeSection: string;
  favoriteLearningExperience: string;
  challengeOvercome: string;
  personalGoalForNextTerm: string;
}): Promise<{ success: boolean; hpc?: HolisticProgressCard; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const hpc = await repository.updateHpcStudentReflection(auth.tenantId, payload.admissionNo, payload);
    safeRevalidateHpcPaths();
    return { success: true, hpc };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save learner self-reflection.',
    };
  }
}

export async function updateHpcParentObservationAction(payload: {
  admissionNo: string;
  studentName: string;
  gradeSection: string;
  homeHabitsObservation: string;
  hobbiesAndCreativePursuits: string;
}): Promise<{ success: boolean; hpc?: HolisticProgressCard; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const hpc = await repository.updateHpcParentObservation(auth.tenantId, payload.admissionNo, payload);
    safeRevalidateHpcPaths();
    return { success: true, hpc };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save parent observation.',
    };
  }
}

export async function finalizeHpcCardAction(
  admissionNo: string
): Promise<{ success: boolean; hpc?: HolisticProgressCard; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'exams:view_results');
    const canFinalize =
      hasRolePermission(auth.roleKey, 'exams:enter_marks') ||
      hasRolePermission(auth.roleKey, 'exams:publish');
    if (!canFinalize) {
      return { success: false, error: 'Only faculty or administrators can finalize 360° HPC cards.' };
    }
    const hpc = await repository.finalizeHpcCard(auth.tenantId, admissionNo);
    safeRevalidateHpcPaths();
    return { success: true, hpc };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to finalize 360° HPC card.',
    };
  }
}
