'use server';

import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { revalidatePath } from 'next/cache';
import { issueTransferCertificate, TransferCertificateRecord } from './transfer-certificate';
import type { BehaviorRecord } from './discipline';

export async function createStudentAction(formData: FormData) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'students:create');

  const fullName = formData.get('fullName') as string;
  const admissionNumber = formData.get('admissionNumber') as string;
  const dob = formData.get('dob') as string;
  const gender = (formData.get('gender') as 'male' | 'female' | 'other') || 'male';
  const classId = formData.get('classId') as string;
  const sectionId = formData.get('sectionId') as string;
  const campusId = (formData.get('campusId') as string) || auth.campusId || 'campus-vk-01';

  if (!fullName || !admissionNumber || !classId || !sectionId) {
    return { success: false, error: 'All mandatory fields must be provided.' };
  }

  const enrollment = await repository.createStudentEnrollment(auth.tenantId, {
    fullName,
    admissionNumber,
    dob,
    gender,
    classId,
    sectionId,
    campusId,
  });

  revalidatePath('/portal/admin');
  revalidatePath('/portal/admin/students');
  revalidatePath('/portal/admin/fees');
  revalidatePath('/portal/admin/attendance');
  revalidatePath('/portal/admin/documents');
  revalidatePath('/portal/teacher');
  revalidatePath('/portal/teacher/attendance');
  revalidatePath('/portal/teacher/marks');
  return { success: true, data: enrollment };
}

export async function getStudentsAction(filters?: { classId?: string; sectionId?: string; search?: string }) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'students:view');
  const students = await repository.getEnrollments(auth.tenantId, filters);
  return { success: true, data: students };
}

export async function issueTransferCertificateAction(
  input: Parameters<typeof issueTransferCertificate>[0]
): Promise<{ success: boolean; certificate?: TransferCertificateRecord; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'certificates:generate');

    const newTc = issueTransferCertificate(input);
    const saved = await repository.saveTransferCertificate(auth.tenantId, newTc);

    revalidatePath('/portal/admin/students');
    revalidatePath('/verify/tc');
    revalidatePath('/portal/parent/certificates');
    return { success: true, certificate: saved };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to issue Transfer Certificate.',
    };
  }
}

export async function revokeTransferCertificateAction(
  id: string
): Promise<{ success: boolean; certificate?: TransferCertificateRecord; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'certificates:generate');

    const updated = await repository.revokeTransferCertificate(auth.tenantId, id);
    if (!updated) {
      return { success: false, error: 'Transfer Certificate record not found.' };
    }

    revalidatePath('/portal/admin/students');
    revalidatePath('/verify/tc');
    revalidatePath('/portal/parent/certificates');
    return { success: true, certificate: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to revoke Transfer Certificate.',
    };
  }
}

export async function addBehaviorRecordAction(
  record: Omit<BehaviorRecord, 'id' | 'studentId' | 'date'>
): Promise<{ success: boolean; records?: BehaviorRecord[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    if (!record.studentName.trim() || !record.description.trim()) {
      return { success: false, error: 'Student name and observation details are required.' };
    }
    const created: BehaviorRecord = {
      ...record,
      id: `beh-${Date.now()}`,
      studentId: `std-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
    };
    const records = await repository.addBehaviorRecord(auth.tenantId, created);
    revalidatePath('/portal/admin/students/discipline');
    revalidatePath('/portal/admin/students');
    return { success: true, records };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save behavior record.',
    };
  }
}
