'use server';

import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { revalidatePath } from 'next/cache';
import {
  LeaveRequest,
  LeaveType,
  calculateLeaveDays,
  validateLeaveRequest,
} from './leave';
import type { HardwarePunchEvent } from './rfid-gate';

export async function markClassAttendanceAction(payload: {
  attendanceDate: string;
  records: Array<{
    enrollmentId: string;
    status: 'present' | 'absent' | 'late' | 'half_day' | 'excused';
    remarks?: string;
  }>;
}) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'attendance:mark');

  const result = await repository.markAttendance(
    auth.tenantId,
    payload.records.map((r) => ({
      ...r,
      attendanceDate: payload.attendanceDate,
    }))
  );

  revalidatePath('/portal/admin');
  revalidatePath('/portal/admin/attendance');
  revalidatePath('/portal/teacher');
  revalidatePath('/portal/teacher/attendance');
  revalidatePath('/portal/parent');
  revalidatePath('/portal/parent/attendance');
  revalidatePath('/portal/student');
  revalidatePath('/portal/student/attendance');
  return { success: true, count: result.recordedCount };
}

export async function submitLeaveRequestAction(payload: {
  studentId: string;
  studentName: string;
  gradeSection: string;
  rollNo: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  reason: string;
  parentContact?: string;
}): Promise<{ success: boolean; leave?: LeaveRequest; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'leaves:apply');

    const validation = validateLeaveRequest({
      startDate: payload.startDate,
      endDate: payload.endDate,
      leaveType: payload.leaveType,
      reason: payload.reason,
    });
    if (!validation.valid) {
      return { success: false, error: validation.errors.join(' ') };
    }

    const totalDays = calculateLeaveDays(payload.startDate, payload.endDate, payload.isHalfDay);
    const created: LeaveRequest = {
      id: `LV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      studentId: payload.studentId,
      studentName: payload.studentName,
      gradeSection: payload.gradeSection,
      rollNo: payload.rollNo,
      leaveType: payload.leaveType,
      startDate: payload.startDate,
      endDate: payload.endDate,
      isHalfDay: payload.isHalfDay,
      totalDays,
      reason: payload.reason.trim(),
      parentContact: payload.parentContact || '+91 98100 12345',
      status: 'PENDING',
      appliedAt: new Date().toISOString(),
    };

    const saved = await repository.submitLeaveRequest(auth.tenantId, created);
    revalidatePath('/portal/parent/leave');
    revalidatePath('/portal/teacher/attendance');
    return { success: true, leave: saved };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit leave request.',
    };
  }
}

export async function decideLeaveRequestAction(payload: {
  leaveId: string;
  decision: 'APPROVE' | 'REJECT';
  remarks?: string;
}): Promise<{ success: boolean; leave?: LeaveRequest; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'leaves:approve');

    const updated = await repository.decideLeaveRequest(
      auth.tenantId,
      payload.leaveId,
      payload.decision,
      payload.remarks
    );
    if (!updated) {
      return { success: false, error: 'Leave request not found.' };
    }

    revalidatePath('/portal/parent/leave');
    revalidatePath('/portal/teacher/attendance');
    return { success: true, leave: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to process leave decision.',
    };
  }
}

export async function recordRfidGatePunchAction(payload: {
  machineId: string;
  badgeUid: string;
  person: { id: string; name: string; type: 'student' | 'staff'; roleOrClass: string };
  direction: 'IN' | 'OUT';
}): Promise<{
  success: boolean;
  accepted?: boolean;
  rejectReason?: string;
  event?: HardwarePunchEvent;
  punches?: HardwarePunchEvent[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'attendance:mark');
    const res = await repository.recordRfidGatePunch(auth.tenantId, payload);
    revalidatePath('/portal/admin/attendance');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to process gate turnstile swipe.',
    };
  }
}
