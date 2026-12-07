'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { NoticeCategory, SchoolNotice, TargetAudience } from './noticeboard';

export async function publishNoticeAction(payload: {
  title: string;
  category: NoticeCategory;
  targetAudience: TargetAudience;
  summary: string;
  content: string;
  isPinned: boolean;
  acknowledgementRequired: boolean;
  signedBy?: string;
}): Promise<{ success: boolean; notice?: SchoolNotice; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'announcements:broadcast');

    if (!payload.title.trim() || !payload.summary.trim() || !payload.content.trim()) {
      return { success: false, error: 'Title, summary, and detailed content are required.' };
    }

    const notice = await repository.publishNotice(auth.tenantId, {
      title: payload.title.trim(),
      category: payload.category,
      targetAudience: payload.targetAudience,
      summary: payload.summary.trim(),
      content: payload.content.trim(),
      signedBy: payload.signedBy || auth.fullName || 'Dr. Kavita Iyer (Principal)',
      isPinned: payload.isPinned,
      acknowledgementRequired: payload.acknowledgementRequired,
    });

    revalidatePath('/portal/admin/notices');
    revalidatePath('/portal/parent/notices');
    revalidatePath('/portal/student/notices');
    revalidatePath('/portal/teacher');
    return { success: true, notice };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to publish circular.',
    };
  }
}

export async function acknowledgeNoticeAction(
  noticeId: string
): Promise<{ success: boolean; notice?: SchoolNotice; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    const updated = await repository.acknowledgeNotice(
      auth.tenantId,
      noticeId,
      auth.userId || 'parent-mehta-01'
    );
    if (!updated) {
      return { success: false, error: 'Circular not found.' };
    }

    revalidatePath('/portal/admin/notices');
    revalidatePath('/portal/parent/notices');
    revalidatePath('/portal/student/notices');
    return { success: true, notice: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record acknowledgement.',
    };
  }
}
