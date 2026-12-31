'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { SchoolHoliday } from './catalog';

export async function addSchoolHolidayAction(payload: {
  name: string;
  category: SchoolHoliday['category'];
  startDate: string;
  endDate?: string;
  totalDays: number;
  applicableTo: SchoolHoliday['applicableTo'];
}): Promise<{ success: boolean; holidays?: SchoolHoliday[]; created?: SchoolHoliday; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'sessions:manage');

    if (!payload.name.trim() || !payload.startDate.trim()) {
      return { success: false, error: 'Holiday name and start date are mandatory.' };
    }

    const res = await repository.addSchoolHoliday(auth.tenantId, {
      name: payload.name.trim(),
      category: payload.category,
      startDate: payload.startDate,
      endDate: payload.endDate || payload.startDate,
      totalDays: Math.max(1, Number(payload.totalDays) || 1),
      applicableTo: payload.applicableTo,
      isAttendanceLinked: true,
    });

    try {
      revalidatePath('/portal/admin/holidays');
      revalidatePath('/portal/parent/calendar');
      revalidatePath('/portal/teacher/calendar');
      revalidatePath('/portal/student/calendar');
    } catch {
      // Safe no-op outside request context
    }

    return { success: true, holidays: res.holidays, created: res.created };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save school holiday.',
    };
  }
}
