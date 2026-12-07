'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';

export async function createHomeworkAction(payload: {
  title: string;
  className: string;
  subject: string;
  dueDate: string;
  maxMarks: number;
  description: string;
}) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'homework:create');
  const faculty = await resolveActiveFaculty(auth.tenantId);

  const created = await repository.createHomeworkAssignment(auth.tenantId, {
    ...payload,
    teacherName: faculty ? `${faculty.full_name}` : undefined,
  });

  revalidatePath('/portal/admin/homework');
  revalidatePath('/portal/teacher/homework');
  revalidatePath('/portal/student/homework');
  revalidatePath('/portal/parent/homework');
  revalidatePath('/portal/teacher');
  revalidatePath('/portal/student');
  revalidatePath('/portal/parent');

  return { success: true, assignment: created };
}

export async function submitStudentHomeworkAction(payload: {
  homeworkId: string;
  enrollmentId: string;
  notes?: string;
}) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'homework:submit');

  const updated = await repository.submitStudentHomework(auth.tenantId, payload);

  revalidatePath('/portal/admin/homework');
  revalidatePath('/portal/teacher/homework');
  revalidatePath('/portal/student/homework');
  revalidatePath('/portal/parent/homework');

  return { success: Boolean(updated), assignment: updated };
}
