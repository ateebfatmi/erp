import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { StaffAttendanceManager } from '@/components/modules/staff/staff-attendance-manager';

export const metadata: Metadata = {
  title: 'My Daily Punch & Geofenced Clock-In | VidyaOS Teacher',
  description: 'View daily biometric punch timestamps, campus geofence status, late arrival marks, and monthly muster roll.',
};

export default async function TeacherMyAttendancePage() {
  const auth = await getVerifiedAuthContext();
  const faculty = await resolveActiveFaculty(auth.tenantId);

  return (
    <div className="max-w-7xl mx-auto">
      <StaffAttendanceManager
        viewMode="teacher"
        currentTeacher={{
          staffId: faculty?.employee_code || 'DPGA-T02',
          staffName: faculty?.full_name || 'Mrs. Sunita Deshmukh',
          department: faculty?.department_name || 'Mathematics',
          designation: faculty?.designation_name || 'PGT Mathematics & Class Teacher (10-A)',
        }}
      />
    </div>
  );
}
