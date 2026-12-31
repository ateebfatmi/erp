import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { DisasterManagementManager } from '@/components/modules/security/disaster-management-manager';

export default async function AdminDisasterManagementPage() {
  const auth = await getVerifiedAuthContext();
  const initialState = await repository.getDisasterManagementState(auth.tenantId);

  return (
    <div className="space-y-6">
      <DisasterManagementManager initialState={initialState} />
    </div>
  );
}
