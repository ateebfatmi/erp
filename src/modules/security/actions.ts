'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import type {
  IncidentSeverity,
  SafetyIncidentReport,
  SafetyIncidentType,
} from './pocso-safety';

export async function fileSafetyIncidentAction(payload: {
  incidentType: SafetyIncidentType;
  severity: IncidentSeverity;
  isAnonymous?: boolean;
  complainantName?: string;
  complainantRole?: 'PARENT' | 'TEACHER' | 'STUDENT' | 'STAFF';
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
