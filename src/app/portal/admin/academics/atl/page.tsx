import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { AtalTinkeringLabManager } from '@/components/modules/academics/atal-tinkering-lab-manager';

export default async function AdminAtlPage() {
  const auth = await getVerifiedAuthContext();
  const initialState = await repository.getAtlState(auth.tenantId);

  return (
    <div className="space-y-6">
      <AtalTinkeringLabManager role="admin" initialState={initialState} />
    </div>
  );
}
