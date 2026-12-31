'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized, hasRolePermission } from '@/lib/permissions/evaluator';
import { repository, type PortalHubsState } from '@/lib/database/repository';
import type {
  SharedResourceBooking,
  TeacherPeerObservation,
} from './hubs-of-learning';

function canManageHubs(roleKey: string): boolean {
  return (
    hasRolePermission(roleKey, 'classes:manage') ||
    hasRolePermission(roleKey, 'attendance:mark') ||
    hasRolePermission(roleKey, 'announcements:broadcast')
  );
}

function safeRevalidateHubs() {
  try {
    revalidatePath('/portal/admin/academics/hubs-of-learning');
  } catch {
    // Safe no-op in unit tests
  }
}

export async function createHubBookingAction(payload: {
  facilityName: string;
  requestingSchoolName: string;
  bookingDate: string;
  timeSlot: string;
  delegationSize: number;
  purpose: string;
}): Promise<{ success: boolean; state?: PortalHubsState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!canManageHubs(auth.roleKey)) {
      return { success: false, error: 'Only faculty or admins can manage Hubs of Learning bookings.' };
    }

    const current = await repository.getHubsOfLearningState(auth.tenantId);
    const created: SharedResourceBooking = {
      id: `res-${Date.now()}`,
      facilityName: payload.facilityName,
      hostSchoolId: 'sch-01',
      hostSchoolName: 'Delhi Public Global Academy',
      requestingSchoolId: 'sch-02',
      requestingSchoolName: payload.requestingSchoolName,
      bookingDate: payload.bookingDate,
      timeSlot: payload.timeSlot,
      delegationSize: Math.max(1, Number(payload.delegationSize) || 20),
      purpose: payload.purpose,
      safetyNOCConfirmed: true,
      status: 'approved',
    };

    const next = await repository.saveHubsOfLearningState(auth.tenantId, {
      ...current,
      bookings: [created, ...current.bookings],
    });
    safeRevalidateHubs();
    return { success: true, state: next };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to reserve shared cluster resource.',
    };
  }
}

export async function updateHubBookingStatusAction(
  bookingId: string,
  status: 'approved' | 'completed'
): Promise<{ success: boolean; state?: PortalHubsState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!canManageHubs(auth.roleKey)) {
      return { success: false, error: 'Unauthorized to update Hub booking status.' };
    }
    const current = await repository.getHubsOfLearningState(auth.tenantId);
    const next = await repository.saveHubsOfLearningState(auth.tenantId, {
      ...current,
      bookings: current.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
    });
    safeRevalidateHubs();
    return { success: true, state: next };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update booking status.',
    };
  }
}

export async function approveHubModerationAction(
  modId: string
): Promise<{ success: boolean; state?: PortalHubsState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!canManageHubs(auth.roleKey)) {
      return { success: false, error: 'Unauthorized to approve Pre-Board moderation.' };
    }
    const current = await repository.getHubsOfLearningState(auth.tenantId);
    const next = await repository.saveHubsOfLearningState(auth.tenantId, {
      ...current,
      moderations: current.moderations.map((m) =>
        m.id === modId ? { ...m, status: 'approved_for_print' } : m
      ),
    });
    safeRevalidateHubs();
    return { success: true, state: next };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to approve Pre-Board moderation.',
    };
  }
}

export async function createHubObservationAction(payload: {
  observerTeacherName: string;
  hostTeacherName: string;
  subject: string;
  grade: string;
  pedagogyDomain: TeacherPeerObservation['pedagogyDomain'];
  reflectionNotes: string;
  bestPracticeShared: string;
}): Promise<{ success: boolean; state?: PortalHubsState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!canManageHubs(auth.roleKey)) {
      return { success: false, error: 'Unauthorized to log peer lesson observations.' };
    }
    const current = await repository.getHubsOfLearningState(auth.tenantId);
    const created: TeacherPeerObservation = {
      id: `obs-${Date.now()}`,
      observerTeacherName: payload.observerTeacherName,
      observerSchoolName: 'Delhi Public Global Academy',
      hostTeacherName: payload.hostTeacherName,
      hostSchoolName: 'Partner Cluster School',
      subject: payload.subject,
      grade: payload.grade,
      observationDate: new Date().toISOString().split('T')[0],
      pedagogyDomain: payload.pedagogyDomain,
      reflectionNotes: payload.reflectionNotes,
      bestPracticeShared: payload.bestPracticeShared,
    };
    const next = await repository.saveHubsOfLearningState(auth.tenantId, {
      ...current,
      observations: [created, ...current.observations],
    });
    safeRevalidateHubs();
    return { success: true, state: next };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record peer observation.',
    };
  }
}
