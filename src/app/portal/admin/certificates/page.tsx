import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedCertificatesHub } from '@/components/modules/certificates/unified-certificates-hub';

export const metadata: Metadata = {
  title: 'Institutional Certificate Studio & Template Designer | VidyaOS Admin',
  description: 'Issue verifiable Bonafide, Character, Sports, and Merit certificates with dynamic templates and digital authorization stamps.',
};

export default async function AdminCertificatesPage() {
  const auth = await getVerifiedAuthContext();
  const [issuedCerts, certificateRequests] = await Promise.all([
    repository.getIssuedCertificates(auth.tenantId),
    repository.getCertificateRequests(auth.tenantId),
  ]);

  return (
    <UnifiedCertificatesHub
      initialTab="issued"
      initialIssuedCertificates={issuedCerts}
      initialRequests={certificateRequests}
    />
  );
}
