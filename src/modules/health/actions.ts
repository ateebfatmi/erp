'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized, hasRolePermission } from '@/lib/permissions/evaluator';
import { repository, type PortalShwpWellnessState } from '@/lib/database/repository';
import type { InfirmaryVisitRecord, StudentHealthCard } from './infirmary';
import type { AnonymousQueryBoxItem, WellnessSession } from './wellness-programme';

function revalidateHealthPaths() {
  try {
    revalidatePath('/portal/admin/health');
    revalidatePath('/portal/parent/health');
    revalidatePath('/portal/student/health');
    revalidatePath('/portal/admin/health/wellness');
    revalidatePath('/portal/student/health/wellness');
  } catch {
    // Safe no-op in tests
  }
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

export async function scheduleShwpSessionAction(
  payload: Omit<WellnessSession, 'id' | 'status'>
): Promise<{ success: boolean; state?: PortalShwpWellnessState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const canManage =
      hasRolePermission(auth.roleKey, 'classes:manage') ||
      hasRolePermission(auth.roleKey, 'attendance:mark');
    if (!canManage) {
      return { success: false, error: 'Only faculty counselors or admins can schedule SHWP sessions.' };
    }
    if (!payload.sessionTitle.trim()) {
      return { success: false, error: 'Session title is required.' };
    }
    const state = await repository.scheduleShwpSession(auth.tenantId, {
      ...payload,
      sessionTitle: payload.sessionTitle.trim(),
    });
    revalidateHealthPaths();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to schedule wellness session.',
    };
  }
}

export async function markShwpSessionConductedAction(
  sessionId: string
): Promise<{ success: boolean; state?: PortalShwpWellnessState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const canManage =
      hasRolePermission(auth.roleKey, 'classes:manage') ||
      hasRolePermission(auth.roleKey, 'attendance:mark');
    if (!canManage) {
      return { success: false, error: 'Only faculty counselors or admins can mark sessions conducted.' };
    }
    const state = await repository.markShwpSessionConducted(auth.tenantId, sessionId);
    revalidateHealthPaths();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update wellness session status.',
    };
  }
}

export async function submitShwpAnonymousQueryAction(payload: {
  grade: string;
  theme: AnonymousQueryBoxItem['theme'];
  queryText: string;
}): Promise<{ success: boolean; state?: PortalShwpWellnessState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!payload.queryText.trim()) {
      return { success: false, error: 'Question text cannot be empty.' };
    }
    const state = await repository.submitShwpAnonymousQuery(auth.tenantId, payload);
    revalidateHealthPaths();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit anonymous wellness question.',
    };
  }
}

export async function resolveShwpAnonymousQueryAction(payload: {
  queryId: string;
  counselorResponse: string;
  status: 'addressed_in_class' | 'referred_for_1on1';
}): Promise<{ success: boolean; state?: PortalShwpWellnessState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const canResolve =
      hasRolePermission(auth.roleKey, 'classes:manage') ||
      hasRolePermission(auth.roleKey, 'attendance:mark');
    if (!canResolve) {
      return { success: false, error: 'Only counselors or educators can record query resolutions.' };
    }
    if (!payload.counselorResponse.trim()) {
      return { success: false, error: 'Counselor observation cannot be empty.' };
    }
    const state = await repository.resolveShwpAnonymousQuery(auth.tenantId, payload);
    revalidateHealthPaths();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save counselor resolution.',
    };
  }
}

export async function incrementShwpPeerCircleAction(
  educatorId: string
): Promise<{ success: boolean; state?: PortalShwpWellnessState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const canManage =
      hasRolePermission(auth.roleKey, 'classes:manage') ||
      hasRolePermission(auth.roleKey, 'attendance:mark');
    if (!canManage) {
      return { success: false, error: 'Only faculty mentors can log peer circles.' };
    }
    const state = await repository.incrementShwpPeerCircle(auth.tenantId, educatorId);
    revalidateHealthPaths();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to log facilitated peer circle.',
    };
  }
}
