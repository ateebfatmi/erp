import React from 'react';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { PublicTcVerifier } from '@/components/modules/students/public-tc-verifier';

export const dynamic = 'force-dynamic';

export default async function PublicTcVerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ tc?: string; q?: string }>;
}) {
  const resolved = await searchParams;
  const [registry, dispatchRecords] = await Promise.all([
    repository.getTransferCertificates(MOCK_TENANT.id),
    repository.getDocumentDispatchRecords(MOCK_TENANT.id),
  ]);
  const initialQuery = resolved.tc || resolved.q || registry[0]?.tcNumber || 'TC/2026/1042';

  return (
    <PublicTcVerifier
      registry={registry}
      dispatchRecords={dispatchRecords}
      initialQuery={initialQuery}
    />
  );
}
