import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedStudentsHub } from '@/components/modules/students/unified-students-hub';

export default async function AdminCwsnPage() {
  const auth = await getVerifiedAuthContext();
  const [transferCertificates, behaviorRecords, noDuesClearances, cwsnProfiles, resourceRoom] =
    await Promise.all([
      repository.getTransferCertificates(auth.tenantId),
      repository.getBehaviorRecords(auth.tenantId),
      repository.getNoDuesClearances(auth.tenantId),
      repository.getCwsnProfiles(auth.tenantId),
      repository.getResourceRoomState(auth.tenantId),
    ]);

  return (
    <UnifiedStudentsHub
      initialTab="cwsn"
      initialTransferCertificates={transferCertificates}
      initialBehaviorRecords={behaviorRecords}
      initialNoDuesClearances={noDuesClearances}
      initialCwsnProfiles={cwsnProfiles}
      initialResourceRoom={resourceRoom}
    />
  );
}
