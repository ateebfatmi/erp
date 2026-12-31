'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { SchoolHoliday } from './catalog';
import type { CalendarEvent } from '@/modules/academics/academic-calendar';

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

export async function addCalendarEventAction(payload: {
  title: string;
  eventType: CalendarEvent['eventType'];
  startDate: string;
  endDate: string;
  description: string;
  isWorkingDayForStudents: boolean;
  isWorkingDayForTeachers: boolean;
}): Promise<{
  success: boolean;
  created?: CalendarEvent;
  events?: CalendarEvent[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'sessions:manage');

    if (!payload.title.trim() || !payload.startDate.trim()) {
      return { success: false, error: 'Event title and start date are mandatory.' };
    }

    const res = await repository.addAcademicCalendarEvent(auth.tenantId, {
      title: payload.title.trim(),
      eventType: payload.eventType,
      startDate: payload.startDate,
      endDate: payload.endDate || payload.startDate,
      description: payload.description.trim() || payload.title.trim(),
      isWorkingDayForStudents: payload.isWorkingDayForStudents,
      isWorkingDayForTeachers: payload.isWorkingDayForTeachers,
      audience: 'ALL',
    });

    try {
      revalidatePath('/portal/admin/calendar');
      revalidatePath('/portal/teacher/calendar');
      revalidatePath('/portal/student/calendar');
      revalidatePath('/portal/parent/calendar');
    } catch {
      // Safe no-op in tests
    }

    return { success: true, created: res.created, events: res.events };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save academic calendar event.',
    };
  }
}
