'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import type { StaffAttendanceRecord, TerminalType } from './biometric-attendance';
import type { CpdAgencyType, CpdTheme, CpdTrainingRecord } from './cpd';

export async function createStaffMemberAction(formData: FormData) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'employees:create');

  const employeeCode = String(formData.get('employeeCode') || '').trim();
  const fullName = String(formData.get('fullName') || '').trim();
  const department = String(formData.get('department') || '').trim();
  const designation = String(formData.get('designation') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const joiningDate =
    String(formData.get('joiningDate') || '').trim() ||
    new Date().toISOString().slice(0, 10);
  const basicSalary = Number(formData.get('basicSalary') || 0);

  if (!employeeCode || !fullName || !department || !designation || basicSalary <= 0) {
    return {
      success: false as const,
      error: 'Employee code, name, department, designation, and positive basic salary are required.',
    };
  }

  const created = await repository.createEmployee(auth.tenantId, {
    employeeCode,
    fullName,
    department,
    designation,
    email: email || `${employeeCode.toLowerCase()}@dpga.edu.in`,
    phone: phone || '+91 98100 00000',
    joiningDate,
    basicSalary,
  });

  revalidatePath('/portal/admin');
  revalidatePath('/portal/admin/staff');
  revalidatePath('/portal/admin/timetable');
  revalidatePath('/portal/admin/reports');
  revalidatePath('/portal/admin/fees');
  return { success: true as const, data: created };
}

export async function recordStaffPunchAction(params: {
  staffId: string;
  staffName: string;
  department: string;
  designation: string;
  date: string;
  punchTime24: string;
  terminalType: TerminalType;
  gpsCoords?: { lat: number; lng: number };
}): Promise<{
  success: boolean;
  record?: StaffAttendanceRecord;
  logs?: StaffAttendanceRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'attendance:mark');
    const res = await repository.recordStaffAttendancePunch(auth.tenantId, params);
    revalidatePath('/portal/admin/staff/attendance');
    revalidatePath('/portal/admin/staff');
    revalidatePath('/portal/teacher/my-attendance');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record biometric punch.',
    };
  }
}

export async function submitCpdRecordAction(params: {
  teacherId: string;
  teacherName: string;
  designation: string;
  programTitle: string;
  organizingAgency: CpdAgencyType;
  theme: CpdTheme;
  completionDate: string;
  durationHours: number;
  certificateNumber: string;
}): Promise<{
  success: boolean;
  created?: CpdTrainingRecord;
  records?: CpdTrainingRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'attendance:mark');
    const res = await repository.submitCpdRecord(auth.tenantId, params);
    revalidatePath('/portal/teacher/cpd');
    revalidatePath('/portal/admin/staff/cpd');
    revalidatePath('/portal/admin/staff');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit CPD training record.',
    };
  }
}

export async function verifyCpdRecordAction(
  recordId: string,
  decision: 'VERIFIED_BY_PRINCIPAL' | 'REJECTED',
  remarks?: string
): Promise<{ success: boolean; records?: CpdTrainingRecord[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'employees:edit');
    const res = await repository.verifyCpdRecord(auth.tenantId, recordId, decision, remarks);
    revalidatePath('/portal/admin/staff/cpd');
    revalidatePath('/portal/admin/staff');
    revalidatePath('/portal/teacher/cpd');
    return { success: true, records: res.records };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update CPD verification status.',
    };
  }
}
