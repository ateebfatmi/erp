import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedInventoryHub } from '@/components/modules/inventory/unified-inventory-hub';

export default async function AdminStorePage() {
  const auth = await getVerifiedAuthContext();
  const [stocks, requisitions, storeState] = await Promise.all([
    repository.getInventoryStocks(auth.tenantId),
    repository.getRequisitions(auth.tenantId),
    repository.getStoreState(auth.tenantId),
  ]);

  return (
    <UnifiedInventoryHub
      initialTab="store"
      initialStocks={stocks}
      initialRequisitions={requisitions}
      initialCatalog={storeState.catalog}
      initialOrders={storeState.orders}
    />
  );
}
