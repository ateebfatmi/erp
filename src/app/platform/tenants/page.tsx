import React from 'react';
import { repository } from '@/lib/database/repository';
import { TenantManager } from '@/components/modules/platform/tenant-manager';
import type { SaaSPlanTier } from '@/modules/platform/tenant-management';

export const dynamic = 'force-dynamic';

export default async function PlatformTenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const [resolved, initialTenants] = await Promise.all([
    searchParams,
    repository.listPlatformTenants(),
  ]);
  const rawPlan = (resolved.plan || '').toUpperCase();
  const initialPlan: 'ALL' | SaaSPlanTier =
    rawPlan === 'STARTER' || rawPlan === 'GROWTH' || rawPlan === 'ENTERPRISE'
      ? rawPlan
      : 'ALL';

  return <TenantManager key={initialPlan} initialPlan={initialPlan} initialTenants={initialTenants} />;
}
