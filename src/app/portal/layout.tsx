import React from 'react';
import { redirect } from 'next/navigation';
import { PortalShell } from '@/components/layout/portal-shell';
import { getVerifiedAuthContext } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'VidyaOS Enterprise ERP Portal',
  description: 'Enterprise School Operating System and ERP SaaS',
};

function isRedirectOrDynamicError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const digest = (err as { digest?: unknown }).digest;
  return (
    typeof digest === 'string' &&
    (digest.startsWith('NEXT_REDIRECT') || digest === 'DYNAMIC_SERVER_USAGE')
  );
}

export default async function PortalLayout({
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

  return (
    <PortalShell currentRole={auth.roleKey} userName={auth.fullName}>
      {children}
    </PortalShell>
  );
}
