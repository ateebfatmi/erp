'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository, type PortalApprovalTask } from '@/lib/database/repository';

export async function decideApprovalTaskAction(payload: {
  taskId: string;
  action: 'approve' | 'reject';
  remarks?: string;
}): Promise<{
  success: boolean;
  task?: PortalApprovalTask | null;
  tasks?: PortalApprovalTask[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'leaves:approve');
    if (!['school_admin', 'principal', 'platform_super_admin'].includes(auth.roleKey)) {
      return {
        success: false,
        error: 'Access Denied: Executive approval authority required.',
      };
    }
    if (payload.action === 'reject' && (!payload.remarks || payload.remarks.trim().length < 3)) {
      return { success: false, error: 'Rejection requires executive decision remarks.' };
    }
    const res = await repository.decideApprovalTask(
      auth.tenantId,
      payload.taskId,
      payload.action,
      payload.remarks
    );
    if (!res.task) {
      return { success: false, error: 'Approval task not found.' };
    }
    revalidatePath('/portal/admin/approvals');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to process approval decision.',
    };
  }
}
