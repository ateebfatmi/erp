import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedStaffHub } from '@/components/modules/staff/unified-staff-hub';

export const metadata: Metadata = {
  title: 'Faculty Biometric Attendance & Muster Roll | VidyaOS Admin',
  description: 'Manage staff biometric clock-ins, mobile geofenced punches, late arrival audits, and monthly payroll muster rolls.',
};

export default async function AdminStaffAttendancePage() {
  const auth = await getVerifiedAuthContext();
  const [employees, staffAttendanceLogs, cpdRecords, substitutionState] = await Promise.all([
    repository.getEmployees(auth.tenantId),
    repository.getStaffAttendanceLogs(auth.tenantId),
    repository.getCpdRecords(auth.tenantId),
    repository.getSubstitutionState(auth.tenantId),
  ]);

  return (
    <UnifiedStaffHub
      initialTab="attendance"
      employees={employees}
      initialStaffAttendanceLogs={staffAttendanceLogs}
      initialCpdRecords={cpdRecords}
      initialSubstitutionState={substitutionState}
    />
  );
}
