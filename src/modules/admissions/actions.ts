'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import { transitionLeadStatus, type AdmissionLead } from './crm';

export async function createAdmissionLeadAction(payload: {
  studentName: string;
  targetClass: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  entranceScore: number;
  admissionFee: number;
  verificationNotes?: string;
}): Promise<{ success: boolean; lead?: AdmissionLead; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'admissions:create');

    if (!payload.studentName.trim() || !payload.parentName.trim() || !payload.parentPhone.trim()) {
      return { success: false, error: 'Student name, guardian name, and phone are mandatory.' };
    }

    const newLead: AdmissionLead = {
      id: `lead-${Date.now()}`,
      studentName: payload.studentName.trim(),
      targetClass: payload.targetClass,
      parentName: payload.parentName.trim(),
      parentPhone: payload.parentPhone.trim(),
      parentEmail: payload.parentEmail?.trim() || 'parent@example.com',
      status: 'applied',
      applicationDate: new Date().toISOString().slice(0, 10),
      entranceScore: Math.min(100, Math.max(0, Number(payload.entranceScore) || 0)),
      admissionFee: payload.admissionFee || 49500,
      verificationNotes:
        payload.verificationNotes?.trim() || 'Walk-in inquiry registered at Admissions Desk',
    };

    const saved = await repository.createAdmissionLead(auth.tenantId, newLead);
    revalidatePath('/portal/admin/admissions');
    return { success: true, lead: saved };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to register applicant.',
    };
  }
}

export async function advanceAdmissionLeadAction(payload: {
  leadId: string;
  nextStatus: AdmissionLead['status'];
}): Promise<{ success: boolean; lead?: AdmissionLead; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'admissions:approve');

    const currentLeads = await repository.getAdmissionLeads(auth.tenantId);
    const current = currentLeads.find((l) => l.id === payload.leadId);
    if (!current) {
      return { success: false, error: 'Admission applicant not found.' };
    }

    const transition = transitionLeadStatus(current.status, payload.nextStatus);
    if (!transition.isValid) {
      return { success: false, error: transition.message };
    }

    const updated = await repository.advanceAdmissionLead(
      auth.tenantId,
      payload.leadId,
      payload.nextStatus
    );
    if (!updated) {
      return { success: false, error: 'Unable to advance applicant stage.' };
    }

    revalidatePath('/portal/admin/admissions');
    return { success: true, lead: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to advance applicant stage.',
    };
  }
}
