import React from 'react';
import { Calendar } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { StudentAttendanceView } from '@/components/modules/attendance/student-attendance-view';

export default async function StudentAttendancePage() {
  const auth = await getVerifiedAuthContext();
  const [enrollments, latestDate, allPunches] = await Promise.all([
    repository.getEnrollments(auth.tenantId),
    repository.getLatestAttendanceDate(auth.tenantId),
    repository.getRfidPunches(auth.tenantId),
  ]);
  const enr = enrollments[0];
  const studentName = enr?.student?.full_name || 'Aarav Mehta';
  const classLabel = enr ? `${enr.class_name || 'Class 10'}-${enr.section_name || 'A'}` : 'Class 10-A';
  const admissionNo = enr?.student?.admission_number || 'DPGA/2021/1042';
  const todayRecords = await repository.getAttendanceByDate(auth.tenantId, latestDate);
  const enrAtt = enr ? todayRecords.find((r) => r.enrollment_id === enr.id) : undefined;
  const studentPunches = allPunches.filter(
    (p) =>
      p.personType === 'student' &&
      (p.personName.toLowerCase() === studentName.toLowerCase() || p.personId === enr?.student_id)
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-600" />
            My Attendance & Gate Biometric Record
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Personal RFID turnstile punches, CBSE Rule 13 compliance clearance, and monthly attendance heatmap for{' '}
            <span className="font-semibold text-slate-800">{studentName}</span> ({classLabel}).
          </p>
        </div>
      </div>

      {/* Main Interactive Student Attendance Suite */}
      <StudentAttendanceView
        studentName={studentName}
        classLabel={classLabel}
        admissionNo={admissionNo}
        latestRollCallStatus={enrAtt?.status || 'present'}
        initialRfidPunches={studentPunches}
      />
    </div>
  );
}
