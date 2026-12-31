import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedTransportHub } from '@/components/modules/transport/unified-transport-hub';

export default async function TransportPage() {
  const auth = await getVerifiedAuthContext();
  const initialTelemetry = await repository.getBusTelemetry(auth.tenantId);

  return <UnifiedTransportHub initialTab="telematics" initialTelemetry={initialTelemetry} />;
}
