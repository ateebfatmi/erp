'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import type { BankQuestion, CognitiveLevel, QuestionType } from './question-bank';
import type { CbtEvaluationResult } from './cbt-engine';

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
