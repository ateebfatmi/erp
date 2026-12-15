import React from 'react';
import { PortalRoleGate } from '@/components/layout/portal-role-gate';

export default async function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalRoleGate
      allowedRoles={['platform_super_admin', 'school_admin', 'student']}
      portalLabel="Student Portal"
    >
      {children}
    </PortalRoleGate>
  );
}
