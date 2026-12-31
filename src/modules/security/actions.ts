'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository, type PortalDisasterState } from '@/lib/database/repository';
import type {
  EvacuationMockDrill,
  FireSafetyEquipment,
  StatutorySafetyCertificate,
} from './disaster-management';
import type {
  IncidentSeverity,
  SafetyAuditItem,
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

function safeRevalidateDisaster() {
  try {
    revalidatePath('/portal/admin/security');
    revalidatePath('/portal/admin/security/disaster-management');
  } catch {
    // Safe no-op in tests
  }
}

export async function addMockDrillAction(
  payload: Omit<EvacuationMockDrill, 'id' | 'status'>
): Promise<{ success: boolean; state?: PortalDisasterState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const state = await repository.addMockDrillRecord(auth.tenantId, payload);
    safeRevalidateDisaster();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record mock drill.',
    };
  }
}

export async function addSafetyCertificateAction(
  payload: Omit<StatutorySafetyCertificate, 'id' | 'status' | 'pdfDocumentUrl'>
): Promise<{ success: boolean; state?: PortalDisasterState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    if (!payload.certificateNumber.trim() || !payload.issuingAuthority.trim()) {
      return { success: false, error: 'Certificate number and issuing authority are mandatory.' };
    }
    const state = await repository.addSafetyCertificateRecord(auth.tenantId, payload);
    safeRevalidateDisaster();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save safety certificate.',
    };
  }
}

export async function addFireEquipmentAction(
  payload: Omit<
    FireSafetyEquipment,
    'id' | 'serialNumber' | 'lastInspectedDate' | 'nextHydroTestDueDate' | 'condition' | 'pressureGaugeNormal'
  >
): Promise<{ success: boolean; state?: PortalDisasterState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    if (!payload.locationFloor.trim()) {
      return { success: false, error: 'Equipment location is mandatory.' };
    }
    const state = await repository.addFireEquipmentRecord(auth.tenantId, payload);
    safeRevalidateDisaster();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to register fire safety unit.',
    };
  }
}

export async function toggleFireEquipmentConditionAction(
  equipmentId: string
): Promise<{ success: boolean; state?: PortalDisasterState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const state = await repository.toggleFireEquipmentCondition(auth.tenantId, equipmentId);
    safeRevalidateDisaster();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to toggle equipment inspection state.',
    };
  }
}

export async function toggleSafetyAuditCheckAction(
  checkId: string
): Promise<{ success: boolean; checklist?: SafetyAuditItem[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'visitors:manage');
    const checklist = await repository.toggleSafetyAuditItem(auth.tenantId, checkId);
    try {
      revalidatePath('/portal/admin/security');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, checklist };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update POCSO safety checklist item.',
    };
  }
}
