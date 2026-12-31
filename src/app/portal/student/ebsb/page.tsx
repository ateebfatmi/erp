import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { EBSBManager } from '@/components/modules/activities/ebsb-manager';

export default async function StudentEBSBPage() {
  const auth = await getVerifiedAuthContext();
  const state = await repository.getEbsbState(auth.tenantId);

  return (
    <div className="space-y-6">
      <EBSBManager
        role="student"
        initialActivities={state.activities}
        initialStudentLogs={state.studentLogs}
      />
    </div>
  );
}
