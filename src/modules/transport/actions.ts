'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import { repository, type PortalBusTelemetryState } from '@/lib/database/repository';

function safeRevalidateTransport() {
  try {
    revalidatePath('/portal/admin/transport');
    revalidatePath('/portal/admin/communication/dispatch');
  } catch {
    // Safe no-op outside request context
  }
}

export async function advanceBusTelemetryStopAction(
  targetStopIndex: number
): Promise<{ success: boolean; telemetry?: PortalBusTelemetryState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');

    const telemetry = await repository.setBusTelemetryStop(auth.tenantId, targetStopIndex);
    safeRevalidateTransport();
    return { success: true, telemetry };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to update GPS telemetry stop.',
    };
  }
}

export async function dispatchBusEtaAlertAction(payload: {
  stopName: string;
  routeName: string;
}): Promise<{
  success: boolean;
  telemetry?: PortalBusTelemetryState;
  dispatchedCount?: number;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');

    const enrollments = await repository.getEnrollments(auth.tenantId);
    const recipients = enrollments.slice(0, 3).map((e, idx) => ({
      name: `Parent of ${e.student?.full_name || 'Student'}`,
      phone: `+91 98110 20${idx + 10}0`,
      studentName: e.student?.full_name || 'Student',
      customData: {
        route: payload.routeName,
        stop: payload.stopName,
        eta: '4 minutes',
      },
    }));

    const batch = await repository.triggerAutomatedDispatchBatch(
      auth.tenantId,
      'BUS_DELAY_ALERT',
      recipients.length > 0
        ? recipients
        : [
            {
              name: 'Route 12 Guardian Group',
              phone: '+91 98110 00001',
              studentName: 'Route 12 Students',
              customData: { route: payload.routeName, stop: payload.stopName, eta: '4 minutes' },
            },
          ]
    );

    const telemetry = await repository.markBusEtaDispatched(
      auth.tenantId,
      new Date().toISOString()
    );
    safeRevalidateTransport();
    return { success: true, telemetry, dispatchedCount: batch.created.length };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to dispatch live bus ETA alert.',
    };
  }
}
