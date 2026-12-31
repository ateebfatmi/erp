'use server';

import { revalidatePath } from 'next/cache';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import {
  repository,
  type PortalBusTelemetryState,
  type PortalFleetMaintenanceState,
  type PortalTransportTripsState,
} from '@/lib/database/repository';
import type { FuelLogEntry } from './maintenance';
import type { DelayReason, TransportAlert } from './delay-broadcast';
import type { FuelRefillLog, TransportTripSheet, TripShift } from './trip-sheets';
import type { TransportRouteRecord } from './routes';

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

export async function triggerTransportSosAction(payload: {
  studentName: string;
  classSection: string;
  routeLabel: string;
}): Promise<{ success: boolean; incidentId?: string; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');

    const res = await repository.fileSafetyIncidentRecord(auth.tenantId, {
      incidentType: 'CAMPUS_INFRASTRUCTURE_HAZARD',
      severity: 'HIGH',
      complainantName: `Guardian of ${payload.studentName}`,
      complainantRole: 'PARENT',
      studentAffectedName: `${payload.studentName} (${payload.classSection})`,
      incidentDate: new Date().toISOString().slice(0, 10),
      incidentLocation: payload.routeLabel || 'School Bus Route',
      narrativeDescription: `Parent triggered live Transport SOS alert for ${payload.studentName} (${payload.classSection}) on ${payload.routeLabel}.`,
    });

    try {
      revalidatePath('/portal/admin/security');
      revalidatePath('/portal/admin/transport');
      revalidatePath('/portal/parent/transport');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, incidentId: res.report.id };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to raise Transport SOS alert.',
    };
  }
}

function safeRevalidateFleet() {
  try {
    revalidatePath('/portal/admin/transport');
    revalidatePath('/portal/admin/transport/maintenance');
    revalidatePath('/portal/admin/transport/routes');
    revalidatePath('/portal/admin/transport/trips');
    revalidatePath('/portal/parent/transport');
  } catch {
    // Safe no-op in tests
  }
}

export async function addFleetFuelLogAction(payload: {
  busId: string;
  date: string;
  litersFilled: number;
  costPerLiter: number;
  currentOdometerKm: number;
}): Promise<{
  success: boolean;
  created?: FuelLogEntry;
  state?: PortalFleetMaintenanceState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');
    const res = await repository.addFleetFuelLog(auth.tenantId, payload);
    safeRevalidateFleet();
    return { success: true, created: res.created, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to record fleet fuel receipt.',
    };
  }
}

export async function completeFleetJobCardAction(
  jobId: string
): Promise<{ success: boolean; state?: PortalFleetMaintenanceState; error?: string }> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');
    const state = await repository.completeFleetJobCard(auth.tenantId, jobId);
    safeRevalidateFleet();
    return { success: true, state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to complete vehicle service card.',
    };
  }
}

export async function dispatchTransportTripAction(payload: {
  busId: string;
  registrationNo: string;
  routeNumber: string;
  shift: TripShift;
  driverName: string;
  conductorName: string;
  breathalyzerTest: 'PASS' | 'FAIL';
  odometerStartKm: number;
  departureTime: string;
  studentsBoardedCount: number;
  busCapacity: number;
}): Promise<{
  success: boolean;
  created?: TransportTripSheet;
  state?: PortalTransportTripsState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');
    const res = await repository.dispatchTransportTrip(auth.tenantId, payload);
    safeRevalidateFleet();
    return { success: true, created: res.created, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to dispatch bus trip.',
    };
  }
}

export async function concludeTransportTripAction(
  tripId: string,
  endKm: number,
  arrivalTime: string
): Promise<{
  success: boolean;
  finished?: TransportTripSheet;
  state?: PortalTransportTripsState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');
    const res = await repository.concludeTransportTrip(auth.tenantId, tripId, endKm, arrivalTime);
    safeRevalidateFleet();
    return { success: true, finished: res.finished, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to conclude bus trip.',
    };
  }
}

export async function logTransportTripFuelAction(payload: {
  busId: string;
  registrationNo: string;
  odometerKmAtRefill: number;
  litresFilled: number;
  pricePerLitre: number;
  fuelBunkBillNo: string;
  driverSignOff: string;
}): Promise<{
  success: boolean;
  created?: FuelRefillLog;
  state?: PortalTransportTripsState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');
    const res = await repository.logTransportTripFuel(auth.tenantId, payload);
    safeRevalidateFleet();
    return { success: true, created: res.created, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to log diesel refill receipt.',
    };
  }
}

export async function broadcastTransportAlertAction(
  payload:
    | {
        kind: 'DELAY';
        routeId: string;
        busNumber: string;
        delayMinutes: number;
        reason: DelayReason;
        customNote: string;
        affectedStops: string[];
      }
    | { kind: 'GEOFENCE'; routeId: string; busNumber: string; stopName: string }
    | { kind: 'SPEED'; routeId: string; busNumber: string; currentSpeedKmh: number }
): Promise<{
  success: boolean;
  created?: TransportAlert | null;
  state?: PortalTransportTripsState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');
    const res = await repository.createTransportAlertRecord(auth.tenantId, payload);
    safeRevalidateFleet();
    return { success: true, created: res.created, state: res.state };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to broadcast transport alert.',
    };
  }
}

export async function addTransportRouteStopAction(payload: {
  routeId: string;
  stopName: string;
  landmark: string;
  morningPickupTime: string;
  afternoonDropTime: string;
  distanceFromSchoolKm: number;
  enrolledStudentsCount: number;
}): Promise<{
  success: boolean;
  routes?: TransportRouteRecord[];
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'transport:manage');
    if (!payload.stopName.trim()) {
      return { success: false, error: 'Stop name is required.' };
    }
    const res = await repository.addTransportRouteStop(auth.tenantId, payload);
    if (!res.route) {
      return { success: false, error: 'Route not found.' };
    }
    safeRevalidateTransport();
    try {
      revalidatePath('/portal/admin/transport/routes');
    } catch {
      // Safe no-op in tests
    }
    return { success: true, routes: res.routes };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to add stop to bus route.',
    };
  }
}
