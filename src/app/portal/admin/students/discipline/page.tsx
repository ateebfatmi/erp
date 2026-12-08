import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedStudentsHub } from '@/components/modules/students/unified-students-hub';

export default async function AdminDisciplinePage() {
  const auth = await getVerifiedAuthContext();
  const [transferCertificates, behaviorRecords, noDuesClearances] = await Promise.all([
    repository.getTransferCertificates(auth.tenantId),
    repository.getBehaviorRecords(auth.tenantId),
    repository.getNoDuesClearances(auth.tenantId),
  ]);

  return (
    <UnifiedStudentsHub
      initialTab="discipline"
      initialTransferCertificates={transferCertificates}
      initialBehaviorRecords={behaviorRecords}
      initialNoDuesClearances={noDuesClearances}
    />
  );
}
