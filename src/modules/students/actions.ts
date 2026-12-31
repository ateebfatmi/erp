'use server';

import {
  repository,
  type PortalAlumniWorkspace,
  type PortalResourceRoomState,
} from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized, hasRolePermission } from '@/lib/permissions/evaluator';
import { revalidatePath } from 'next/cache';
import { issueTransferCertificate, TransferCertificateRecord } from './transfer-certificate';
import type { BehaviorRecord } from './discipline';
import type { DepartmentKey, StudentClearanceRecord } from './no-dues';
import type { CwsnStudentProfile, IepGoalStatus } from '@/modules/academics/cwsn-iep';
import type { AlumniProfile, MentorshipSessionRequest, TranscriptRequest } from './alumni';
import type { SensoryEquipment, TherapySessionLog } from '@/modules/academics/inclusive-resource-room';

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

export async function initiateNoDuesClearanceAction(data: {
  studentId?: string;
  studentName: string;
  admissionNo: string;
  gradeSection: string;
  fatherName: string;
  withdrawalReason: string;
}): Promise<{
  success: boolean;
  created?: StudentClearanceRecord;
  clearances?: StudentClearanceRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    if (!data.studentName.trim() || !data.admissionNo.trim() || !data.fatherName.trim()) {
      return {
        success: false,
        error: 'Student name, admission number, and guardian name are required.',
      };
    }

    const res = await repository.initiateNoDuesClearanceRecord(auth.tenantId, {
      studentId: data.studentId?.trim() || `std-${Date.now()}`,
      studentName: data.studentName.trim(),
      admissionNo: data.admissionNo.trim(),
      gradeSection: data.gradeSection.trim() || 'Class 10-A',
      fatherName: data.fatherName.trim(),
      withdrawalReason: data.withdrawalReason.trim() || 'Parent Transfer Request',
    });

    revalidatePath('/portal/admin/students/clearance');
    revalidatePath('/portal/admin/students/tc');
    revalidatePath('/portal/admin/students');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to initiate No-Dues clearance.',
    };
  }
}

export async function grantDepartmentClearanceAction(
  clearanceId: string,
  department: DepartmentKey
): Promise<{ success: boolean; clearances?: StudentClearanceRecord[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    const res = await repository.grantNoDuesDepartmentClearance(
      auth.tenantId,
      clearanceId,
      department
    );
    revalidatePath('/portal/admin/students/clearance');
    revalidatePath('/portal/admin/students/tc');
    revalidatePath('/portal/admin/students');
    return { success: true, clearances: res.clearances };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to grant department clearance.',
    };
  }
}

export async function updateCwsnIepGoalAction(payload: {
  studentId: string;
  goalId: string;
  status: IepGoalStatus;
  progressPercentage: number;
  educatorNotes?: string;
}): Promise<{ success: boolean; profile?: CwsnStudentProfile; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const allowed =
      hasRolePermission(auth.roleKey, 'students:edit') ||
      hasRolePermission(auth.roleKey, 'exams:enter_marks');
    if (!allowed) {
      return {
        success: false,
        error: `Role "${auth.roleKey}" cannot modify student IEP milestone records.`,
      };
    }

    const updated = await repository.updateCwsnIepGoal(auth.tenantId, payload);
    if (!updated) {
      return { success: false, error: 'CWSN student profile not found.' };
    }

    try {
      revalidatePath('/portal/admin/students');
      revalidatePath('/portal/admin/students/cwsn');
    } catch {
      // Safe no-op in unit tests
    }

    return { success: true, profile: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update CWSN IEP goal.',
    };
  }
}

export async function bookAlumniMentorshipAction(payload: {
  mentorId: string;
  studentAdmissionNo: string;
  studentName: string;
  studentGrade: string;
  statementOfPurpose: string;
  preferredSlot: string;
}): Promise<{
  success: boolean;
  created?: MentorshipSessionRequest;
  sessions?: MentorshipSessionRequest[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');

    const res = await repository.bookAlumniMentorshipSession(auth.tenantId, payload);
    try {
      revalidatePath('/portal/student/alumni');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, created: res.created, sessions: res.sessions };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to book alumni mentorship slot.',
    };
  }
}

export async function registerAlumniProfileAction(
  payload: Omit<AlumniProfile, 'id'>
): Promise<{
  success: boolean;
  created?: AlumniProfile;
  workspace?: PortalAlumniWorkspace;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    if (!payload.name.trim() || !payload.admissionNo.trim() || !payload.higherEducation.trim()) {
      return {
        success: false,
        error: 'Graduate name, admission number, and university details are mandatory.',
      };
    }

    const res = await repository.registerAlumniProfile(auth.tenantId, payload);
    try {
      revalidatePath('/portal/admin/alumni');
      revalidatePath('/portal/student/alumni');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, created: res.created, workspace: res.workspace };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to register alumni profile.',
    };
  }
}

export async function updateTranscriptStatusAction(
  requestId: string,
  status: TranscriptRequest['status']
): Promise<{ success: boolean; workspace?: PortalAlumniWorkspace; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    const workspace = await repository.updateTranscriptStatus(auth.tenantId, requestId, status);
    try {
      revalidatePath('/portal/admin/alumni');
    } catch {
      // Safe no-op
    }
    return { success: true, workspace };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update transcript status.',
    };
  }
}

export async function concludeMentorshipSessionAction(
  sessionId: string
): Promise<{ success: boolean; sessions?: MentorshipSessionRequest[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    const sessions = await repository.concludeAlumniMentorshipSession(auth.tenantId, sessionId);
    try {
      revalidatePath('/portal/admin/alumni');
      revalidatePath('/portal/student/alumni');
    } catch {
      // Safe no-op
    }
    return { success: true, sessions };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to conclude mentorship session.',
    };
  }
}

function safeRevalidateResourceRoom() {
  try {
    revalidatePath('/portal/admin/students');
    revalidatePath('/portal/admin/students/cwsn');
  } catch {
    // Safe no-op
  }
}

export async function toggleResourceEquipmentAction(
  equipmentId: string,
  studentId?: string,
  studentName?: string
): Promise<{ success: boolean; state?: PortalResourceRoomState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const allowed =
      hasRolePermission(auth.roleKey, 'students:edit') ||
      hasRolePermission(auth.roleKey, 'exams:enter_marks');
    if (!allowed) {
      return { success: false, error: 'Unauthorized to assign sensory equipment.' };
    }
    const state = await repository.toggleResourceEquipment(
      auth.tenantId,
      equipmentId,
      studentId,
      studentName
    );
    safeRevalidateResourceRoom();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update sensory equipment checkout.',
    };
  }
}

export async function createResourceEquipmentAction(
  payload: Omit<SensoryEquipment, 'id' | 'serialNumber' | 'status' | 'lastSanitizedAt'>
): Promise<{ success: boolean; state?: PortalResourceRoomState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    if (!payload.name.trim()) {
      return { success: false, error: 'Equipment name is mandatory.' };
    }
    const state = await repository.createResourceEquipment(auth.tenantId, payload);
    safeRevalidateResourceRoom();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to register sensory aid.',
    };
  }
}

export async function createTherapySessionAction(
  payload: Omit<TherapySessionLog, 'id' | 'sessionDate' | 'status'>
): Promise<{ success: boolean; state?: PortalResourceRoomState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const allowed =
      hasRolePermission(auth.roleKey, 'students:edit') ||
      hasRolePermission(auth.roleKey, 'exams:enter_marks');
    if (!allowed) {
      return { success: false, error: 'Unauthorized to log specialist therapy sessions.' };
    }
    const state = await repository.createTherapySession(auth.tenantId, payload);
    safeRevalidateResourceRoom();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record therapy session.',
    };
  }
}
