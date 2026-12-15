import React from 'react';
import { redirect } from 'next/navigation';
import { PortalShell } from '@/components/layout/portal-shell';
import { PortalAccessDenied } from '@/components/layout/portal-access-denied';
import { canAccessPortalGroup, getVerifiedAuthContext } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'VidyaOS Platform Super Admin',
  description: 'Global SaaS Multi-Tenant Provisioning & Management Hub',
};

function isRedirectOrDynamicError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const digest = (err as { digest?: unknown }).digest;
  return (
    typeof digest === 'string' &&
    (digest.startsWith('NEXT_REDIRECT') || digest === 'DYNAMIC_SERVER_USAGE')
  );
}

export default async function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let auth;
  try {
    auth = await getVerifiedAuthContext();
  } catch (err) {
    if (isRedirectOrDynamicError(err)) throw err;
    redirect('/sign-in');
  }

  if (!canAccessPortalGroup(auth.roleKey, ['platform_super_admin'])) {
    return (
      <PortalShell currentRole={auth.roleKey} userName={auth.fullName}>
        <PortalAccessDenied roleKey={auth.roleKey} requiredPortal="Platform Super Admin" />
      </PortalShell>
    );
  }

  return (
    <PortalShell currentRole={auth.roleKey} userName={auth.fullName}>
      {children}
    </PortalShell>
  );
}
