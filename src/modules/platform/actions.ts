'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { hasRolePermission } from '@/lib/permissions/evaluator';
import { repository, type PortalSchoolSettings } from '@/lib/database/repository';
import type { BoardAffiliation, Campus, AcademicSession } from '@/lib/database/types';
import type { SaaSPlanTier, TenantAccount } from './tenant-management';

export interface OnboardingProvisionResult {
  success: boolean;
  code?: 'AUTH_REQUIRED' | 'FORBIDDEN' | 'VALIDATION' | 'UNKNOWN';
  error?: string;
  provisioned?: {
    tenant: TenantAccount;
    campus: Campus;
    session: AcademicSession;
    settings: PortalSchoolSettings;
  };
}

export async function provisionTenantOnboardingAction(payload: {
  schoolName: string;
  subdomain: string;
  affiliation: BoardAffiliation;
  campusName: string;
  campusCode: string;
  sessionName: string;
  planTier?: SaaSPlanTier;
  primaryEmail?: string;
}): Promise<OnboardingProvisionResult> {
  let auth;
  try {
    auth = await getVerifiedAuthContext();
  } catch (err: unknown) {
    return {
      success: false,
      code: 'AUTH_REQUIRED',
      error:
        err instanceof Error
          ? err.message
          : 'Please sign in to provision a live school workspace.',
    };
  }

  const canProvision =
    auth.roleKey === 'unassigned' || hasRolePermission(auth.roleKey, 'tenant:manage');
  if (!canProvision) {
    return {
      success: false,
      code: 'FORBIDDEN',
      error: `Role "${auth.roleKey}" is not authorized to provision school workspaces.`,
    };
  }

  try {
    const provisioned = await repository.provisionTenantWorkspace({
      schoolName: payload.schoolName,
      subdomain: payload.subdomain,
      affiliation: payload.affiliation,
      campusName: payload.campusName,
      campusCode: payload.campusCode,
      sessionName: payload.sessionName,
      planTier: payload.planTier || 'GROWTH',
      primaryEmail: payload.primaryEmail,
      actingTenantId: auth.tenantId,
    });

    try {
      revalidatePath('/platform');
      revalidatePath('/platform/tenants');
      revalidatePath('/portal/admin');
      revalidatePath('/portal/admin/settings');
    } catch {
      // Safe no-op outside Next.js request context (e.g. unit tests)
    }

    return {
      success: true,
      provisioned,
    };
  } catch (err: unknown) {
    return {
      success: false,
      code: 'VALIDATION',
      error: err instanceof Error ? err.message : 'Unable to provision tenant workspace.',
    };
  }
}

export async function togglePlatformTenantStatusAction(
  tenantId: string
): Promise<{ success: boolean; tenants?: TenantAccount[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    if (!hasRolePermission(auth.roleKey, 'tenant:manage')) {
      return {
        success: false,
        error: `Role "${auth.roleKey}" is not authorized to change tenant status.`,
      };
    }
    const tenants = await repository.togglePlatformTenantStatus(tenantId);
    try {
      revalidatePath('/platform');
      revalidatePath('/platform/tenants');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, tenants };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to toggle platform tenant status.',
    };
  }
}

export async function submitDemoConsultationAction(payload: {
  contactName: string;
  officialEmail: string;
  phone: string;
  institutionCity: string;
}): Promise<{ success: boolean; consultationId?: string; error?: string }> {
  try {
    if (
      !payload.contactName.trim() ||
      !payload.officialEmail.trim() ||
      !payload.phone.trim() ||
      !payload.institutionCity.trim()
    ) {
      return { success: false, error: 'All consultation fields are required.' };
    }
    const created = await repository.submitDemoConsultation(payload);
    return { success: true, consultationId: created.id };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit consultation request.',
    };
  }
}
