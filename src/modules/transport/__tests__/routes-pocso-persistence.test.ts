import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import { addTransportRouteStopAction } from '../actions';
import { toggleSafetyAuditCheckAction } from '@/modules/security/actions';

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

describe('Bus Route Stops & POCSO Safety Checklist Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists newly added bus stops with RBAC across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'parent-1', tenantId, roleKey: 'parent' });
    const blocked = await addTransportRouteStopAction({
      routeId: 'RT-01',
      stopName: 'Unauthorized Stop',
      landmark: 'None',
      morningPickupTime: '07:10 AM',
      afternoonDropTime: '02:20 PM',
      distanceFromSchoolKm: 4.5,
      enrolledStudentsCount: 2,
    });
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const before = await repository.getTransportRouteCatalog(tenantId);
    const route = before[0];
    const initialStops = route.stops.length;

    const res = await addTransportRouteStopAction({
      routeId: route.routeId,
      stopName: 'Vasant Kunj Sector B Gate',
      landmark: 'Mother Dairy Booth',
      morningPickupTime: '07:22 AM',
      afternoonDropTime: '02:35 PM',
      distanceFromSchoolKm: 7.4,
      enrolledStudentsCount: 6,
    });
    expect(res.success).toBe(true);
    const updatedRoute = res.routes?.find((r) => r.routeId === route.routeId);
    expect(updatedRoute?.stops.length).toBe(initialStops + 1);

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getTransportRouteCatalog(tenantId);
    expect(
      reloaded
        .find((r) => r.routeId === route.routeId)
        ?.stops.some((s) => s.stopName === 'Vasant Kunj Sector B Gate')
    ).toBe(true);
  });

  it('persists POCSO campus safety checklist audit toggles with RBAC across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const initial = await repository.getSafetyAuditChecklist(tenantId);
    const target = initial[0];

    const blocked = await toggleSafetyAuditCheckAction(target.id);
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const toggled = await toggleSafetyAuditCheckAction(target.id);
    expect(toggled.success).toBe(true);
    expect(toggled.checklist?.find((c) => c.id === target.id)?.isCompliant).toBe(
      !target.isCompliant
    );

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getSafetyAuditChecklist(tenantId);
    expect(reloaded.find((c) => c.id === target.id)?.isCompliant).toBe(!target.isCompliant);
  });
});
