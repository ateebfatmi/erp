'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { InfirmaryVisitRecord, StudentHealthCard } from './infirmary';

function revalidateHealthPaths() {
  revalidatePath('/portal/admin/health');
  revalidatePath('/portal/parent/health');
  revalidatePath('/portal/student/health');
}

export async function logInfirmaryVisitAction(payload: {
  studentId: string;
  complaint: string;
  temperatureF: number;
  pulseRateBpm: number;
  firstAidGiven: string;
}): Promise<{
  success: boolean;
  visit?: InfirmaryVisitRecord;
  visits?: InfirmaryVisitRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    if (!payload.complaint.trim()) {
      return { success: false, error: 'Chief complaint is required.' };
    }
    const res = await repository.logInfirmaryVisit(auth.tenantId, {
      ...payload,
      complaint: payload.complaint.trim(),
    });
    if (!res.visit) {
      return { success: false, error: 'Student health card not found.' };
    }
    revalidateHealthPaths();
    return { success: true, visit: res.visit, visits: res.visits };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to log clinic visit.',
    };
  }
}

export async function dischargeInfirmaryVisitAction(payload: {
  visitId: string;
  nextStatus: 'DISCHARGED_TO_CLASS' | 'HOSPITAL_TRANSFERRED';
}): Promise<{ success: boolean; visits?: InfirmaryVisitRecord[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    const res = await repository.dischargeInfirmaryVisit(
      auth.tenantId,
      payload.visitId,
      payload.nextStatus
    );
    revalidateHealthPaths();
    return { success: true, visits: res.visits };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update OPD discharge status.',
    };
  }
}

export async function updateStudentBiometricsAction(payload: {
  studentId: string;
  heightCm: number;
  weightKg: number;
}): Promise<{ success: boolean; cards?: StudentHealthCard[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:edit');
    const res = await repository.updateStudentBiometrics(auth.tenantId, payload);
    revalidateHealthPaths();
    return { success: true, cards: res.cards };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update biometric measurements.',
    };
  }
}

export async function submitMedicalExemptionAction(payload: {
  studentId: string;
  studentName: string;
  reason: string;
  duration: string;
  type: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!payload.reason.trim()) {
      return { success: false, error: 'Please specify medical justification.' };
    }
    await repository.submitMedicalExemption(auth.tenantId, {
      ...payload,
      reason: payload.reason.trim(),
    });
    revalidateHealthPaths();
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit medical exemption request.',
    };
  }
}
