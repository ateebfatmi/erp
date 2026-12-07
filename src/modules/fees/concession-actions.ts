'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { ConcessionType, FeeConcessionApplication } from './concessions';

export async function applyFeeConcessionAction(payload: {
  admissionNumber: string;
  studentName: string;
  gradeClass: string;
  concessionType: ConcessionType;
  originalQuarterlyTuition: number;
  customPercent?: number;
  supportingDocDescription: string;
  autoApprove?: boolean;
  sanctionedBy?: string;
}): Promise<{
  success: boolean;
  application?: FeeConcessionApplication;
  applications?: FeeConcessionApplication[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'fees:collect');
    const res = await repository.applyFeeConcession(auth.tenantId, payload);
    revalidatePath('/portal/admin/fees/concessions');
    revalidatePath('/portal/admin/fees');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to apply fee concession.',
    };
  }
}

export async function sanctionFeeConcessionAction(
  concessionId: string
): Promise<{ success: boolean; applications?: FeeConcessionApplication[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'fees:collect');
    const applications = await repository.sanctionFeeConcession(
      auth.tenantId,
      concessionId,
      auth.fullName || 'Dr. Anita Roy (Principal)'
    );
    revalidatePath('/portal/admin/fees/concessions');
    revalidatePath('/portal/admin/fees');
    return { success: true, applications };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to sanction concession.',
    };
  }
}

export async function rejectFeeConcessionAction(payload: {
  concessionId: string;
  reason: string;
}): Promise<{ success: boolean; applications?: FeeConcessionApplication[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'fees:collect');
    if (payload.reason.trim().length < 3) {
      return { success: false, error: 'Please enter a valid official rejection reason.' };
    }
    const applications = await repository.rejectFeeConcession(
      auth.tenantId,
      payload.concessionId,
      payload.reason.trim()
    );
    revalidatePath('/portal/admin/fees/concessions');
    return { success: true, applications };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to reject concession.',
    };
  }
}
