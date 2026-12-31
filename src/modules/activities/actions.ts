'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized, hasRolePermission } from '@/lib/permissions/evaluator';
import {
  repository,
  type PortalEbsbState,
  type PortalHouseChampionshipState,
  type PortalSportsMeetState,
  type PortalStudentCouncilState,
} from '@/lib/database/repository';
export type { PortalSportsMeetState, PortalStudentCouncilState };
import type { EBSBPillar } from './ebsb';
import type { AgeGroup, SahodayaCategory, SahodayaEvent } from './sahodaya';
import type { HouseName } from './house-system';
import type { CouncilPost } from './student-council';

function isEducatorOrAdmin(roleKey: string): boolean {
  return (
    hasRolePermission(roleKey, 'classes:manage') ||
    hasRolePermission(roleKey, 'attendance:mark') ||
    hasRolePermission(roleKey, 'announcements:broadcast')
  );
}

function safeRevalidateActivities() {
  try {
    revalidatePath('/portal/admin/activities');
    revalidatePath('/portal/admin/activities/ebsb');
    revalidatePath('/portal/admin/activities/sahodaya');
    revalidatePath('/portal/student/ebsb');
    revalidatePath('/portal/student/activities');
  } catch {
    // Safe no-op in tests
  }
}

export async function createEbsbActivityAction(payload: {
  title: string;
  pillar: EBSBPillar;
  scheduledDate: string;
  participantCount: number;
  pairedStateFocus: string;
  description: string;
}): Promise<{ success: boolean; state?: PortalEbsbState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or administrators can schedule EBSB events.' };
    }
    if (!payload.title.trim()) {
      return { success: false, error: 'Activity title is mandatory.' };
    }

    const state = await repository.createEbsbActivity(auth.tenantId, {
      title: payload.title.trim(),
      pillar: payload.pillar,
      scheduledDate: payload.scheduledDate,
      targetGrades: ['Class 9', 'Class 10'],
      participantCount: Math.max(1, Number(payload.participantCount) || 30),
      pairedStateFocus: payload.pairedStateFocus,
      description: payload.description.trim(),
    });
    safeRevalidateActivities();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to create EBSB activity.',
    };
  }
}

export async function completeEbsbActivityAction(
  activityId: string
): Promise<{ success: boolean; state?: PortalEbsbState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or administrators can file EBSB completion.' };
    }
    const state = await repository.completeEbsbActivity(auth.tenantId, activityId);
    safeRevalidateActivities();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to complete EBSB activity.',
    };
  }
}

export async function logEbsbBhashaPracticeAction(
  studentLogId: string,
  delta = 5
): Promise<{ success: boolean; state?: PortalEbsbState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const state = await repository.logEbsbBhashaPractice(auth.tenantId, studentLogId, delta);
    safeRevalidateActivities();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record language practice.',
    };
  }
}

export async function createSahodayaEventAction(payload: {
  title: string;
  clusterName: string;
  hostSchool: string;
  venueAddress: string;
  eventDate: string;
  reportingTime: string;
  category: SahodayaCategory;
  ageGroup: AgeGroup;
  transportMode: 'school_bus' | 'school_van' | 'direct_parent_drop';
  vehicleNumber?: string;
}): Promise<{ success: boolean; created?: SahodayaEvent; events?: SahodayaEvent[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or administrators can create Sahodaya events.' };
    }
    if (!payload.title.trim() || !payload.hostSchool.trim() || !payload.venueAddress.trim()) {
      return { success: false, error: 'Event title, host school, and venue are required.' };
    }

    const res = await repository.createSahodayaEvent(auth.tenantId, payload);
    safeRevalidateActivities();
    return { success: true, created: res.created, events: res.events };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to register Sahodaya event.',
    };
  }
}

export async function updateSahodayaEventAction(
  mutation:
    | { kind: 'TOGGLE_CONSENT'; eventId: string; delegateId: string }
    | { kind: 'TOGGLE_MEDICAL'; eventId: string; delegateId: string }
    | { kind: 'DISPATCH'; eventId: string }
    | {
        kind: 'RESULT';
        eventId: string;
        position: NonNullable<SahodayaEvent['result']>['position'];
        trophyWon: string;
        remarks: string;
      }
): Promise<{ success: boolean; events?: SahodayaEvent[]; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return {
        success: false,
        error: 'Only faculty or administrators can update Sahodaya delegation records.',
      };
    }

    const events = await repository.updateSahodayaEventMutation(auth.tenantId, mutation);
    safeRevalidateActivities();
    return { success: true, events };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update Sahodaya event.',
    };
  }
}

export async function concludeHouseEventAction(payload: {
  eventId: string;
  firstHouse: HouseName;
  secondHouse: HouseName;
  thirdHouse: HouseName;
  honorees: string[];
}): Promise<{
  success: boolean;
  state?: PortalHouseChampionshipState;
  pointsAwarded?: Record<HouseName, number>;
  concludedTitle?: string;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty or administrators can publish podium results.' };
    }
    if (
      new Set([payload.firstHouse, payload.secondHouse, payload.thirdHouse]).size < 3
    ) {
      return {
        success: false,
        error: '1st, 2nd, and 3rd podium positions must belong to distinct houses.',
      };
    }

    const res = await repository.concludeHouseEvent(auth.tenantId, payload);
    safeRevalidateActivities();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to publish House Championship results.',
    };
  }
}

export async function castStudentCouncilVoteAction(payload: {
  voterAdmissionNo: string;
  postId: CouncilPost;
  candidateId: string;
}): Promise<{ success: boolean; state?: PortalStudentCouncilState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const state = await repository.castStudentCouncilBallot(auth.tenantId, payload);
    safeRevalidateActivities();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record council ballot.',
    };
  }
}

export async function recordSportsHeatResultAction(
  heatId: string,
  finishOrder: Array<{ athleteId: string; finishTimeOrDistance: string }>
): Promise<{ success: boolean; state?: PortalSportsMeetState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    if (!isEducatorOrAdmin(auth.roleKey)) {
      return { success: false, error: 'Only faculty officials can certify track heat results.' };
    }
    const state = await repository.recordSportsHeatResult(auth.tenantId, heatId, finishOrder);
    safeRevalidateActivities();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record track heat results.',
    };
  }
}
