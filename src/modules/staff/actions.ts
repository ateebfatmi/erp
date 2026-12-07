'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';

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
