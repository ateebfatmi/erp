'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import type { CanteenTransaction, StudentCanteenWallet } from './canteen';
import type { FacilityReservation } from './resource-booking';

export async function rechargeCanteenWalletAction(payload: {
  studentId: string;
  amount: number;
  studentName?: string;
  classSection?: string;
}): Promise<{ success: boolean; wallet?: StudentCanteenWallet; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      return { success: false, error: 'Recharge amount must be greater than zero.' };
    }
    const wallet = await repository.rechargeCanteenWallet(
      auth.tenantId,
      payload.studentId,
      payload.amount,
      payload.studentName,
      payload.classSection
    );
    revalidatePath('/portal/admin/canteen');
    revalidatePath('/portal/parent/canteen');
    return { success: true, wallet };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to recharge canteen wallet.',
    };
  }
}

export async function updateCanteenLimitAction(payload: {
  studentId: string;
  dailySpendLimit: number;
  studentName?: string;
  classSection?: string;
}): Promise<{ success: boolean; wallet?: StudentCanteenWallet; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    const wallet = await repository.updateCanteenLimit(
      auth.tenantId,
      payload.studentId,
      Math.max(20, Number(payload.dailySpendLimit) || 150),
      payload.studentName,
      payload.classSection
    );
    revalidatePath('/portal/admin/canteen');
    revalidatePath('/portal/parent/canteen');
    return { success: true, wallet };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update spend limit.',
    };
  }
}

export async function checkoutCanteenPosAction(payload: {
  studentId: string;
  itemId: string;
  quantity: number;
}): Promise<{
  success: boolean;
  allowed?: boolean;
  wallet?: StudentCanteenWallet;
  transaction?: CanteenTransaction;
  transactions?: CanteenTransaction[];
  errorMessage?: string;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    const res = await repository.checkoutCanteenPurchase(
      auth.tenantId,
      payload.studentId,
      payload.itemId,
      payload.quantity
    );
    revalidatePath('/portal/admin/canteen');
    revalidatePath('/portal/parent/canteen');
    return {
      success: true,
      allowed: res.allowed,
      wallet: res.wallet,
      transaction: res.transaction,
      transactions: res.transactions,
      errorMessage: res.errorMessage,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to process canteen checkout.',
    };
  }
}

export async function createFacilityReservationAction(
  payload: Omit<FacilityReservation, 'id' | 'status'>
): Promise<{
  success: boolean;
  bookings?: FacilityReservation[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    const res = await repository.bookFacilitySlot(auth.tenantId, payload);
    if (!res.allowed) {
      return { success: false, error: res.errorMessage || 'Facility slot collision detected.' };
    }
    revalidatePath('/portal/admin/facilities');
    revalidatePath('/portal/teacher/facilities');
    return { success: true, bookings: res.bookings };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to reserve facility slot.',
    };
  }
}
