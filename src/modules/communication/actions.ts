'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import type { NoticeCategory, SchoolNotice, TargetAudience } from './noticeboard';
import type {
  GrievanceCategory,
  GrievancePriority,
  GrievanceTicket,
} from './grievance';
import type { StudentConsentRecord } from './consent';
import type {
  DispatchChannel,
  DispatchRecord,
  DispatchTriggerType,
} from './automated-dispatch';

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
    await assertAuthorized(auth, 'students:view');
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

export async function createGrievanceTicketAction(payload: {
  studentId: string;
  studentName: string;
  parentName: string;
  category: GrievanceCategory;
  priority: GrievancePriority;
  subject: string;
  description: string;
}): Promise<{ success: boolean; ticket?: GrievanceTicket; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!payload.subject.trim() || !payload.description.trim()) {
      return { success: false, error: 'Subject and detailed description are required.' };
    }

    const existing = await repository.getGrievanceTickets(auth.tenantId);
    const ticketNo = `GRV-2026-${String(existing.length + 90).padStart(3, '0')}`;
    const now = new Date();
    const deadlineDate = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const stamp = now.toISOString().replace('T', ' ').substring(0, 16);

    const created: GrievanceTicket = {
      id: `grv-${Date.now()}`,
      ticketNo,
      studentId: payload.studentId,
      studentName: payload.studentName,
      parentName: payload.parentName,
      parentPhone: '+91 98112 00412',
      category: payload.category,
      priority: payload.priority,
      subject: payload.subject.trim(),
      description: payload.description.trim(),
      createdAt: stamp,
      slaDeadline: deadlineDate.toISOString().replace('T', ' ').substring(0, 16),
      status: 'OPEN',
      assignedOfficer: 'Parent Redressal Cell Desk',
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderRole: 'PARENT',
          senderName: payload.parentName,
          messageText: payload.description.trim(),
          timestamp: stamp,
        },
      ],
    };

    const ticket = await repository.createGrievanceTicket(auth.tenantId, created);
    revalidatePath('/portal/admin/helpdesk');
    revalidatePath('/portal/parent/helpdesk');
    return { success: true, ticket };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to log grievance ticket.',
    };
  }
}

export async function replyGrievanceTicketAction(payload: {
  ticketId: string;
  role: 'parent' | 'admin';
  senderName: string;
  messageText: string;
}): Promise<{ success: boolean; ticket?: GrievanceTicket; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!payload.messageText.trim()) {
      return { success: false, error: 'Reply message cannot be empty.' };
    }

    const isAdminSender = ['school_admin', 'principal', 'platform_super_admin'].includes(
      auth.roleKey
    );
    const ticket = await repository.replyGrievanceTicket(auth.tenantId, payload.ticketId, {
      id: `msg-${Date.now()}`,
      senderRole: isAdminSender && payload.role === 'admin' ? 'SCHOOL_ADMIN' : 'PARENT',
      senderName: payload.senderName,
      messageText: payload.messageText.trim(),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
    });
    if (!ticket) {
      return { success: false, error: 'Grievance ticket not found.' };
    }

    revalidatePath('/portal/admin/helpdesk');
    revalidatePath('/portal/parent/helpdesk');
    return { success: true, ticket };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to send reply.',
    };
  }
}

export async function escalateGrievanceTicketAction(
  ticketId: string
): Promise<{ success: boolean; ticket?: GrievanceTicket; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const ticket = await repository.escalateGrievanceTicket(
      auth.tenantId,
      ticketId,
      'Parent requested direct Principal review.'
    );
    if (!ticket) {
      return { success: false, error: 'Grievance ticket not found.' };
    }
    revalidatePath('/portal/admin/helpdesk');
    revalidatePath('/portal/parent/helpdesk');
    return { success: true, ticket };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to escalate ticket.',
    };
  }
}

export async function resolveGrievanceTicketAction(payload: {
  ticketId: string;
  resolutionNotes: string;
}): Promise<{ success: boolean; ticket?: GrievanceTicket; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'announcements:broadcast');
    if (!payload.resolutionNotes.trim()) {
      return { success: false, error: 'Resolution notes are required.' };
    }
    const ticket = await repository.resolveGrievanceTicketRecord(
      auth.tenantId,
      payload.ticketId,
      payload.resolutionNotes.trim(),
      'Head of Redressal Cell'
    );
    if (!ticket) {
      return { success: false, error: 'Grievance ticket not found.' };
    }
    revalidatePath('/portal/admin/helpdesk');
    revalidatePath('/portal/parent/helpdesk');
    return { success: true, ticket };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to resolve ticket.',
    };
  }
}

export async function recordParentalConsentAction(payload: {
  campaignId: string;
  studentId: string;
  studentName?: string;
  admissionNo?: string;
  classSection?: string;
  rollNo?: string;
  decision: 'GRANTED' | 'DECLINED';
  parentName: string;
  emergencyPhone: string;
  notes?: string;
}): Promise<{ success: boolean; records?: StudentConsentRecord[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!payload.parentName.trim() || !payload.emergencyPhone.trim()) {
      return { success: false, error: 'Guardian name and emergency phone number are required.' };
    }

    const records = await repository.saveConsentDecision(auth.tenantId, {
      ...payload,
      parentName: payload.parentName.trim(),
      emergencyPhone: payload.emergencyPhone.trim(),
      notes: payload.notes?.trim(),
    });

    revalidatePath('/portal/admin/consent');
    revalidatePath('/portal/parent/consent');
    return { success: true, records };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to save parental consent decision.',
    };
  }
}

export async function sendManualDispatchAction(payload: {
  channel: DispatchChannel;
  recipientPhone: string;
  recipientName: string;
  studentName: string;
  content: string;
}): Promise<{
  success: boolean;
  created?: DispatchRecord;
  logs?: DispatchRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'announcements:broadcast');
    if (!payload.content.trim() || !payload.recipientPhone.trim()) {
      return { success: false, error: 'Recipient phone number and message content are required.' };
    }
    const res = await repository.sendManualDispatchRecord(auth.tenantId, payload);
    revalidatePath('/portal/admin/communication/dispatch');
    revalidatePath('/portal/admin/communication');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to send dispatch message.',
    };
  }
}

export async function triggerAutomatedDispatchAction(
  triggerType: DispatchTriggerType,
  entries: {
    name: string;
    phone: string;
    studentName: string;
    customData?: Record<string, string>;
  }[]
): Promise<{
  success: boolean;
  created?: DispatchRecord[];
  logs?: DispatchRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'announcements:broadcast');
    const res = await repository.triggerAutomatedDispatchBatch(
      auth.tenantId,
      triggerType,
      entries
    );
    revalidatePath('/portal/admin/communication/dispatch');
    revalidatePath('/portal/admin/communication');
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to execute automated dispatch batch.',
    };
  }
}
