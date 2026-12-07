'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import type { TimetableSlot } from '@/lib/database/types';

export async function saveTimetableSlotAction(payload: {
  sectionId: string;
  dayOfWeek: TimetableSlot['day_of_week'];
  periodNumber: number;
  subjectName: string;
  teacherName: string;
  roomNumber: string;
  startTime?: string;
  endTime?: string;
}) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'timetable:manage');

  const saved = await repository.saveTimetableSlot(auth.tenantId, payload);

  revalidatePath('/portal/admin/timetable');
  revalidatePath('/portal/teacher/timetable');
  revalidatePath('/portal/student/timetable');
  revalidatePath('/portal/parent/timetable');

  return { success: true, slot: saved };
}
