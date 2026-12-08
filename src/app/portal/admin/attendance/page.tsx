import React from 'react';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { Badge } from '@/components/ui/badge';
import { CalendarCheck, CalendarDays, Radio } from 'lucide-react';
import { RfidGateSimulator } from '@/components/modules/attendance/rfid-gate-simulator';
import { AdminAttendanceRegister } from '@/components/modules/attendance/admin-attendance-register';

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ sectionId?: string; date?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const selectedSectionId = resolved.sectionId || 'all';
  const selectedDate =
    resolved.date || (await repository.getLatestAttendanceDate(auth.tenantId));

  const [classes, sections, enrollments, attendanceList, rfidPunches] = await Promise.all([
    repository.getClasses(auth.tenantId),
    repository.getSections(auth.tenantId),
    repository.getEnrollments(
      auth.tenantId,
      selectedSectionId === 'all' ? undefined : { sectionId: selectedSectionId }
    ),
    repository.getAttendanceByDate(
      auth.tenantId,
      selectedDate,
      selectedSectionId === 'all' ? undefined : selectedSectionId
    ),
    repository.getRfidPunches(auth.tenantId),
  ]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-emerald-600" />
            Class Attendance Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Multi-section daily muster roll with bulk marking and instant parent absence alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1 text-xs py-1 px-3 font-mono">
            <CalendarDays className="h-3.5 w-3.5 text-slate-500" />
            {selectedDate}
          </Badge>
          <Badge variant="default" className="text-xs py-1 px-3">
            {selectedSectionId === 'all' ? 'All Sections' : 'Section Filter Active'}
          </Badge>
        </div>
      </div>

      {/* Interactive Attendance Register with Section & Date Switcher */}
      <AdminAttendanceRegister
        key={`${selectedSectionId}-${selectedDate}`}
        enrollments={enrollments}
        initialAttendance={attendanceList}
        classes={classes}
        sections={sections}
        selectedSectionId={selectedSectionId}
        selectedDate={selectedDate}
      />

      {/* Hardware Gate Turnstile & Biometric Stream */}
      <div>
        <h2 className="text-sm font-bold text-slate-800 mb-3 uppercase tracking-wide flex items-center gap-2">
          <Radio className="h-4 w-4 text-emerald-600 animate-pulse" />
          Physical Gate Turnstiles &amp; Biometric RFID Stream
        </h2>
        <RfidGateSimulator initialPunches={rfidPunches} />
      </div>
    </div>
  );
}
