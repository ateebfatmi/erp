'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';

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
