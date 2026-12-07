'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import {
  repository,
  type PortalCertificateRequest,
  type PortalIssuedCertificate,
} from '@/lib/database/repository';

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
