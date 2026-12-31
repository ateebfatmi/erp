import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import { raiseConsumablePurchaseOrderAction } from '../actions';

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

describe('Inventory Consumable Stock & Purchase Order Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('enforces inventory:manage RBAC and persists replenished stock across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const blocked = await raiseConsumablePurchaseOrderAction('STK-LAB-04');
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const initial = await repository.getInventoryStocks(tenantId);
    const beforeQty = initial.find((s) => s.id === 'STK-LAB-04')!.currentStock;

    const raised = await raiseConsumablePurchaseOrderAction('STK-LAB-04');
    expect(raised.success).toBe(true);
    expect(raised.po?.orderQty).toBeGreaterThan(0);
    const afterQty = raised.stocks?.find((s) => s.id === 'STK-LAB-04')!.currentStock;
    expect(afterQty).toBe(beforeQty + raised.po!.orderQty);

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getInventoryStocks(tenantId);
    expect(reloaded.find((s) => s.id === 'STK-LAB-04')?.currentStock).toBe(afterQty);
  });
});
