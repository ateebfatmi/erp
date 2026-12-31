import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedTransportHub } from '@/components/modules/transport/unified-transport-hub';

export default async function AdminTransportMaintenancePage() {
  const auth = await getVerifiedAuthContext();
  const [initialTelemetry, initialMaintenance, initialTripsState] = await Promise.all([
    repository.getBusTelemetry(auth.tenantId),
    repository.getFleetMaintenanceState(auth.tenantId),
    repository.getTransportTripsState(auth.tenantId),
  ]);

  return (
    <UnifiedTransportHub
      initialTab="maintenance"
      initialTelemetry={initialTelemetry}
      initialMaintenance={initialMaintenance}
      initialTripsState={initialTripsState}
    />
  );
}
