import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  advanceBusTelemetryStopAction,
  dispatchBusEtaAlertAction,
  triggerTransportSosAction,
} from '../actions';
import { addCalendarEventAction } from '@/modules/holidays/actions';

function attachMemoryAdapter() {
  const dbRows = new Map<string, unknown>();
  const adapter: DomainPersistenceAdapter = {
    async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
      const val = dbRows.get(`${tenantId}:${domainKey}`);
      return val === undefined ? null : (structuredClone(val) as T);
    },
    async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
      dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
    },
  };
  setDomainPersistenceAdapter(adapter);
}

describe('Bus Telematics & Academic Calendar Persistence Actions', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists live GPS stop progress and queues BUS_DELAY_ALERT SMS dispatch logs for parents', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'parent-1', tenantId, roleKey: 'parent' });
    const blocked = await advanceBusTelemetryStopAction(4);
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const moved = await advanceBusTelemetryStopAction(4);
    expect(moved.success).toBe(true);
    expect(moved.telemetry?.currentStopIndex).toBe(4);

    const etaRes = await dispatchBusEtaAlertAction({
      stopName: 'Vasant Vihar Priya Cinema',
      routeName: 'Route 12',
    });
    expect(etaRes.success).toBe(true);
    expect(etaRes.dispatchedCount).toBeGreaterThan(0);

    repository.clearMemoryCacheForTests();
    const [hydratedTelemetry, dispatchLogs] = await Promise.all([
      repository.getBusTelemetry(tenantId),
      repository.getDispatchLogs(tenantId),
    ]);
    expect(hydratedTelemetry.currentStopIndex).toBe(4);
    expect(hydratedTelemetry.lastDispatchAt).toBeTruthy();
    expect(dispatchLogs.some((d) => d.triggerType === 'BUS_DELAY_ALERT')).toBe(true);
  });

  it('persists admin calendar events across cold starts for all portal views', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const created = await addCalendarEventAction({
      title: 'Annual Science Expo & Innovation Showcase',
      eventType: 'SCHOOL_EVENT',
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      description: 'Open house exhibition for all grades.',
      isWorkingDayForStudents: true,
      isWorkingDayForTeachers: true,
    });
    expect(created.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const events = await repository.getAcademicCalendarEvents(tenantId);
    expect(
      events.some((e) => e.title === 'Annual Science Expo & Innovation Showcase')
    ).toBe(true);
  });

  it('records parent Transport SOS into safety incidents audit trail', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'parent-1', tenantId, roleKey: 'parent' });
    const sosRes = await triggerTransportSosAction({
      studentName: 'Aarav Mehta',
      classSection: 'Class 10-A',
      routeLabel: 'Route 12 (South Delhi)',
    });
    expect(sosRes.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const incidents = await repository.getSafetyIncidents(tenantId);
    expect(incidents.some((inc) => inc.id === sosRes.incidentId)).toBe(true);
  });
});
