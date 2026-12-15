'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type {
  IncidentSeverity,
  SafetyIncidentReport,
  SafetyIncidentType,
} from './pocso-safety';
import type {
  ExitReason,
  StudentEarlyGatepass,
  VisitorPass,
  VisitorType,
} from './gatepass';

export async function fileSafetyIncidentAction(payload: {
  incidentType: SafetyIncidentType;
  severity: IncidentSeverity;
  isAnonymous?: boolean;
  complainantName?: string;
  complainantRole?: 'PARENT' | 'TEACHER' | 'STUDENT' | 'ANONYMOUS';
  studentAffectedName?: string;
  incidentDate: string;
  incidentLocation: string;
  narrativeDescription: string;
}): Promise<{
  success: boolean;
  report?: SafetyIncidentReport;
  incidents?: SafetyIncidentReport[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const res = await repository.fileSafetyIncidentRecord(auth.tenantId, payload);
    revalidatePath('/portal/admin/security');
    revalidatePath('/portal/parent/helpdesk');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to file confidential safety report.',
    };
  }
}

export async function resolveSafetyIncidentAction(payload: {
  incidentId: string;
  notes: string;
}): Promise<{
  success: boolean;
  incidents?: SafetyIncidentReport[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const res = await repository.resolveSafetyIncidentRecord(
      auth.tenantId,
      payload.incidentId,
      payload.notes.trim() || 'Committee inquiry concluded and protective measure instituted.'
    );
    revalidatePath('/portal/admin/security');
    revalidatePath('/portal/parent/helpdesk');
    return { success: true, incidents: res.incidents };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update safety incident.',
    };
  }
}

export async function createVisitorPassAction(payload: {
  visitorName: string;
  visitorPhone: string;
  visitorType: VisitorType;
  purpose: string;
  hostName: string;
  hostDepartment: string;
  vehicleNumber?: string;
}): Promise<{
  success: boolean;
  pass?: VisitorPass;
  visitors?: VisitorPass[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const res = await repository.createVisitorPassRecord(auth.tenantId, payload);
    revalidatePath('/portal/admin/security');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to issue visitor pass.',
    };
  }
}

export async function checkoutVisitorAction(passId: string): Promise<{
  success: boolean;
  visitors?: VisitorPass[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const res = await repository.checkoutVisitorRecord(auth.tenantId, passId);
    revalidatePath('/portal/admin/security');
    return { success: true, visitors: res.visitors };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to check out visitor.',
    };
  }
}

export async function issueEarlyGatepassAction(payload: {
  studentId: string;
  studentName: string;
  gradeSection: string;
  admissionNo: string;
  reason: ExitReason;
  detailedCause: string;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  authorizedByTeacher: string;
}): Promise<{
  success: boolean;
  gatepass?: StudentEarlyGatepass;
  gatepasses?: StudentEarlyGatepass[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const res = await repository.issueEarlyGatepassRecord(auth.tenantId, payload);
    revalidatePath('/portal/admin/security');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to issue early gatepass.',
    };
  }
}

export async function confirmGatepassExitAction(gatepassId: string): Promise<{
  success: boolean;
  gatepasses?: StudentEarlyGatepass[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const res = await repository.confirmGatepassExitRecord(auth.tenantId, gatepassId);
    revalidatePath('/portal/admin/security');
    return { success: true, gatepasses: res.gatepasses };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to confirm perimeter exit.',
    };
  }
}
