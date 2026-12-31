import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  addFireEquipmentAction,
  addMockDrillAction,
  toggleFireEquipmentConditionAction,
} from '../actions';
import {
  addFleetFuelLogAction,
  completeFleetJobCardAction,
} from '@/modules/transport/actions';
import { INITIAL_SERVICE_CARDS } from '@/modules/transport/maintenance';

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

describe('Disaster Management & Fleet Maintenance Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists evacuation mock drills, fire equipment, and inspection state across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const blocked = await addMockDrillAction({
      drillType: 'FIRE_EVACUATION',
      scheduledDate: '2026-12-20',
      drillStartTime: '11:00 AM',
      drillEndTime: '11:03 AM',
      totalOccupantsPresent: 1450,
      totalEvacuatedSafely: 1450,
      evacuationDurationSeconds: 155,
      safeAssemblyArea: 'Cricket Ground',
      floorWardensReporting: 12,
      unaccountedSimulatedCount: 0,
      evaluatorRemarks: 'Fast evacuation.',
      correctiveActionsRequired: [],
    });
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const drillRes = await addMockDrillAction({
      drillType: 'EARTHQUAKE_DROP_COVER_HOLD',
      scheduledDate: '2026-12-21',
      drillStartTime: '10:30 AM',
      drillEndTime: '10:33 AM',
      totalOccupantsPresent: 1480,
      totalEvacuatedSafely: 1480,
      evacuationDurationSeconds: 162,
      safeAssemblyArea: 'Main Athletics Field',
      floorWardensReporting: 14,
      unaccountedSimulatedCount: 0,
      evaluatorRemarks: 'Zero unaccounted personnel.',
      correctiveActionsRequired: ['Replace corridor B buzzer'],
    });
    expect(drillRes.success).toBe(true);

    const eqRes = await addFireEquipmentAction({
      type: 'CO2_EXTINGUISHER',
      capacityOrRating: '4.5 Kg',
      locationFloor: 'Science Wing Second Floor',
      serviceVendor: 'Minimax Fire',
    });
    expect(eqRes.success).toBe(true);
    const addedId = eqRes.state?.equipment.at(-1)?.id || '';
    await toggleFireEquipmentConditionAction(addedId);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getDisasterManagementState(tenantId);
    expect(hydrated.drills.some((d) => d.safeAssemblyArea === 'Main Athletics Field')).toBe(true);
    expect(hydrated.equipment.find((e) => e.id === addedId)?.condition).toBe('REFILL_REQUIRED');
  });

  it('persists fleet fuel mileage receipts and service job card completions across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const fuelRes = await addFleetFuelLogAction({
      busId: 'bus-01',
      date: '2026-12-29',
      litersFilled: 50,
      costPerLiter: 90,
      currentOdometerKm: 69100,
    });
    expect(fuelRes.success).toBe(true);
    expect(fuelRes.created?.totalCost).toBe(4500);

    const jobId = INITIAL_SERVICE_CARDS[0]?.id || '';
    if (jobId) {
      const srvRes = await completeFleetJobCardAction(jobId);
      expect(srvRes.success).toBe(true);
    }

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getFleetMaintenanceState(tenantId);
    expect(hydrated.fuelLogs.some((f) => f.currentOdometerKm === 69100)).toBe(true);
    if (jobId) {
      expect(hydrated.jobCards.find((j) => j.id === jobId)?.status).toBe('COMPLETED');
    }
  });
});
