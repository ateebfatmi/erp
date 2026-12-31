'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository, type PortalInventoryPoResult } from '@/lib/database/repository';
import type {
  DepartmentType,
  IndentRequisition,
  RequisitionPriority,
  RequisitionStatus,
} from './requisition';
import type { StockItem } from './depreciation';
import type { StoreItem, StoreOrder, UniformSize } from './school-store';

function revalidateInventoryPaths() {
  try {
    revalidatePath('/portal/admin/inventory');
    revalidatePath('/portal/admin/inventory/requisition');
    revalidatePath('/portal/admin/inventory/store');
    revalidatePath('/portal/teacher/requisition');
    revalidatePath('/portal/student/store');
    revalidatePath('/portal/parent/store');
  } catch {
    // Safe no-op in tests
  }
}

export async function createRequisitionAction(payload: {
  department: DepartmentType;
  requesterName: string;
  requesterEmployeeCode: string;
  itemName: string;
  quantityRequested: number;
  unit: string;
  priority: RequisitionPriority;
  justificationPurpose: string;
}): Promise<{
  success: boolean;
  requisition?: IndentRequisition;
  requisitions?: IndentRequisition[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'attendance:mark');
    if (!payload.itemName.trim()) {
      return { success: false, error: 'Item name is required.' };
    }
    const res = await repository.submitRequisition(auth.tenantId, payload);
    revalidateInventoryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to submit requisition.',
    };
  }
}

export async function updateRequisitionStatusAction(payload: {
  reqId: string;
  newStatus: RequisitionStatus;
  remarks: string;
}): Promise<{
  success: boolean;
  updatedItem?: IndentRequisition;
  requisitions?: IndentRequisition[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'inventory:manage');
    const res = await repository.advanceRequisitionStatus(
      auth.tenantId,
      payload.reqId,
      payload.newStatus,
      payload.remarks
    );
    revalidateInventoryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update requisition status.',
    };
  }
}

export async function createStoreReservationAction(payload: {
  admissionNo: string;
  studentName: string;
  gradeClass: string;
  requestedItems: Array<{ itemId: string; quantity: number; selectedSize?: UniformSize }>;
}): Promise<{
  success: boolean;
  order?: StoreOrder;
  catalog?: StoreItem[];
  orders?: StoreOrder[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const res = await repository.reserveStoreItems(auth.tenantId, payload);
    revalidateInventoryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to place store order.',
    };
  }
}

export async function markStoreOrderCollectedAction(orderId: string): Promise<{
  success: boolean;
  orders?: StoreOrder[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'inventory:manage');
    const res = await repository.collectStoreOrder(auth.tenantId, orderId);
    revalidateInventoryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to mark order collected.',
    };
  }
}

export async function adjustStoreStockAction(payload: {
  itemId: string;
  delta: number;
}): Promise<{ success: boolean; catalog?: StoreItem[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'inventory:manage');
    const res = await repository.adjustStoreStock(auth.tenantId, payload.itemId, payload.delta);
    revalidateInventoryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to adjust store stock.',
    };
  }
}

export async function raiseConsumablePurchaseOrderAction(stockId: string): Promise<{
  success: boolean;
  po?: PortalInventoryPoResult;
  stocks?: StockItem[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'inventory:manage');
    const res = await repository.raiseConsumablePurchaseOrder(auth.tenantId, stockId);
    revalidateInventoryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to generate purchase order.',
    };
  }
}
