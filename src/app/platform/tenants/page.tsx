import React from 'react';
import { TenantManager } from '@/components/modules/platform/tenant-manager';
import type { SaaSPlanTier } from '@/modules/platform/tenant-management';

export default async function PlatformTenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const resolved = await searchParams;
  const rawPlan = (resolved.plan || '').toUpperCase();
  const initialPlan: 'ALL' | SaaSPlanTier =
    rawPlan === 'STARTER' || rawPlan === 'GROWTH' || rawPlan === 'ENTERPRISE'
      ? rawPlan
      : 'ALL';

  return <TenantManager key={initialPlan} initialPlan={initialPlan} />;
}
