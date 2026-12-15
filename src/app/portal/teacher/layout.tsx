import React from 'react';
import { PortalRoleGate } from '@/components/layout/portal-role-gate';

export default async function TeacherPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalRoleGate
      allowedRoles={['platform_super_admin', 'school_admin', 'principal', 'teacher']}
      portalLabel="Teacher Workspace"
    >
      {children}
    </PortalRoleGate>
  );
}
