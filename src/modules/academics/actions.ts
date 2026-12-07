'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import type { PtmSlot } from './ptm';

export async function bookPtmSlotAction(payload: {
  slotId: string;
  studentId: string;
  studentName: string;
  parentName: string;
  studentRollNo: string;
  discussionNotes?: string;
}): Promise<{ success: boolean; slots?: PtmSlot[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    const slots = await repository.reservePtmSlot(auth.tenantId, payload.slotId, {
      studentId: payload.studentId,
      studentName: payload.studentName,
      parentName: payload.parentName.trim() || 'Parent Guardian',
      studentRollNo: payload.studentRollNo,
      discussionNotes: payload.discussionNotes,
    });

    revalidatePath('/portal/parent/ptm');
    revalidatePath('/portal/teacher/ptm');
    return { success: true, slots };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to book PTM slot.',
    };
  }
}

export async function cancelPtmSlotAction(slotId: string): Promise<{
  success: boolean;
  slots?: PtmSlot[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    const slots = await repository.releasePtmSlot(auth.tenantId, slotId);

    revalidatePath('/portal/parent/ptm');
    revalidatePath('/portal/teacher/ptm');
    return { success: true, slots };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to cancel PTM slot.',
    };
  }
}
