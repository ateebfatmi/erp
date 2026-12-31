import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedStaffHub } from '@/components/modules/staff/unified-staff-hub';

export default async function AdminStaffSubstitutionPage() {
  const auth = await getVerifiedAuthContext();
  const [employees, staffAttendanceLogs, cpdRecords, substitutionState] = await Promise.all([
    repository.getEmployees(auth.tenantId),
    repository.getStaffAttendanceLogs(auth.tenantId),
    repository.getCpdRecords(auth.tenantId),
    repository.getSubstitutionState(auth.tenantId),
  ]);

  return (
    <UnifiedStaffHub
      initialTab="substitution"
      employees={employees}
      initialStaffAttendanceLogs={staffAttendanceLogs}
      initialCpdRecords={cpdRecords}
      initialSubstitutionState={substitutionState}
    />
  );
}
