'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import {
  repository,
  type PortalCertificateRequest,
  type PortalIssuedCertificate,
} from '@/lib/database/repository';
import type { DocumentCategory, IssuedCertificateRecord } from './dispatch';

function safeRevalidateDocumentPaths() {
  try {
    revalidatePath('/portal/admin/certificates');
    revalidatePath('/portal/admin/documents');
    revalidatePath('/portal/student/certificates');
    revalidatePath('/portal/parent/certificates');
  } catch {
    // Safe no-op in tests
  }
}

export async function issueCertificateAction(payload: {
  studentName: string;
  admissionNumber: string;
  className: string;
  certificateType: PortalIssuedCertificate['certificateType'];
  issuedBy?: string;
}): Promise<{ success: boolean; certificate?: PortalIssuedCertificate; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'certificates:generate');

    if (!payload.studentName.trim() || !payload.admissionNumber.trim()) {
      return { success: false, error: 'Student name and admission number are required.' };
    }

    const certificate = await repository.issueCertificateRecord(auth.tenantId, {
      studentName: payload.studentName.trim(),
      admissionNumber: payload.admissionNumber.trim(),
      className: payload.className,
      certificateType: payload.certificateType,
      issuedBy: payload.issuedBy || 'Principal Office',
    });

    revalidatePath('/portal/admin/certificates');
    revalidatePath('/portal/student/certificates');
    revalidatePath('/portal/parent/certificates');
    return { success: true, certificate };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to issue certificate.',
    };
  }
}

export async function submitCertificateRequestAction(payload: {
  enrollmentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  type: string;
  purpose: string;
  urgency: 'Normal (3-5 Days)' | 'Urgent (24 Hours)';
  remarks?: string;
}): Promise<{ success: boolean; request?: PortalCertificateRequest; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    if (!payload.purpose.trim()) {
      return { success: false, error: 'Please specify the purpose for the certificate.' };
    }

    const request = await repository.submitCertificateRequest(auth.tenantId, {
      enrollmentId: payload.enrollmentId,
      studentName: payload.studentName,
      admissionNo: payload.admissionNo,
      className: payload.className,
      type: payload.type,
      purpose: payload.purpose.trim(),
      urgency: payload.urgency,
      remarks: payload.remarks,
    });

    revalidatePath('/portal/admin/certificates');
    revalidatePath('/portal/student/certificates');
    revalidatePath('/portal/parent/certificates');
    return { success: true, request };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit certificate request.',
    };
  }
}

export async function approveCertificateRequestAction(requestId: string): Promise<{
  success: boolean;
  request?: PortalCertificateRequest;
  certificate?: PortalIssuedCertificate;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'certificates:generate');

    const res = await repository.approveCertificateRequest(auth.tenantId, requestId);
    if (!res) {
      return { success: false, error: 'Certificate request not found.' };
    }

    revalidatePath('/portal/admin/certificates');
    revalidatePath('/portal/student/certificates');
    revalidatePath('/portal/parent/certificates');
    return { success: true, request: res.request, certificate: res.certificate };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to approve certificate request.',
    };
  }
}

export async function issueDocumentDispatchAction(payload: {
  documentType: DocumentCategory;
  studentOrStaffId: string;
  recipientName: string;
  admissionOrEmployeeNo: string;
  className: string;
  academicSession: string;
  issuedBy: string;
  reasonOrRemarks: string;
}): Promise<{
  success: boolean;
  created?: IssuedCertificateRecord;
  records?: IssuedCertificateRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'certificates:generate');
    if (!payload.recipientName.trim()) {
      return { success: false, error: 'Recipient name is required.' };
    }
    const res = await repository.issueDocumentDispatchRecord(auth.tenantId, {
      ...payload,
      recipientName: payload.recipientName.trim(),
      issuedBy: payload.issuedBy.trim() || 'Principal Office',
    });
    safeRevalidateDocumentPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to issue official certificate.',
    };
  }
}

export async function revokeDocumentDispatchAction(payload: {
  recordId: string;
  reason: string;
}): Promise<{
  success: boolean;
  revokedRecord?: IssuedCertificateRecord | null;
  records?: IssuedCertificateRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'certificates:generate');
    if (!payload.reason.trim()) {
      return { success: false, error: 'Mandatory revocation reason is required.' };
    }
    const res = await repository.revokeDocumentDispatchRecord(
      auth.tenantId,
      payload.recordId,
      payload.reason
    );
    safeRevalidateDocumentPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to revoke issued document.',
    };
  }
}
