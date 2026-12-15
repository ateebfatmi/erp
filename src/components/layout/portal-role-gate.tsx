import React from 'react';
import { getVerifiedAuthContext, canAccessPortalGroup } from '@/lib/auth/session';
import { PortalAccessDenied } from '@/components/layout/portal-access-denied';

export async function PortalRoleGate({
  allowedRoles,
  portalLabel,
  children,
}: {
  allowedRoles: readonly string[];
  portalLabel: string;
  children: React.ReactNode;
}) {
  const auth = await getVerifiedAuthContext();
  if (!canAccessPortalGroup(auth.roleKey, allowedRoles)) {
    return <PortalAccessDenied roleKey={auth.roleKey} requiredPortal={portalLabel} />;
  }
  return <>{children}</>;
}
