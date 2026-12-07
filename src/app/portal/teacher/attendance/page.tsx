import React from 'react';
import { UserCheck } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { TeacherAttendanceManager } from '@/components/modules/attendance/teacher-attendance-manager';

export default async function TeacherAttendancePage() {
  const auth = await getVerifiedAuthContext();
  const latestDate = await repository.getLatestAttendanceDate(auth.tenantId);
  const [sectionEnrollments, attendanceRecords, leaveRequests] = await Promise.all([
    repository.getEnrollments(auth.tenantId, { sectionId: 'sec-10-a' }),
    repository.getAttendanceByDate(auth.tenantId, latestDate, 'sec-10-a'),
    repository.getLeaveRequests(auth.tenantId),
  ]);

  const enrollments =
    sectionEnrollments.length > 0
      ? sectionEnrollments
      : await repository.getEnrollments(auth.tenantId);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-indigo-600" />
            Class Attendance Muster &amp; Leave Authorization Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Section-level daily roll call, automated parent leave sanctioning, and real-time attendance persistence.
          </p>
        </div>
      </div>

      {/* Main Interactive Teacher Muster Roll & Leave Inbox */}
      <TeacherAttendanceManager
        initialEnrollments={enrollments}
        initialAttendance={attendanceRecords}
        initialLeaveRequests={leaveRequests}
        attendanceDate={latestDate}
        sectionLabel="Grade 10-A"
      />
    </div>
  );
}
