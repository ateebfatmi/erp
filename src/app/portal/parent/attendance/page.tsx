import React from 'react';
import { Calendar } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { ParentLeaveManager } from '@/components/modules/attendance/parent-leave-manager';

export default async function ParentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const [{ child, childrenOptions, childName, classLabel }, faculty] = await Promise.all([
    resolveParentChildContext(auth.tenantId, resolved.childId),
    resolveActiveFaculty(auth.tenantId),
  ]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-600" />
            Student Attendance & Digital Leave Portal
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time biometric attendance for <span className="font-semibold text-slate-700">{childName}</span> ({classLabel}), CBSE Rule 13 (75% compulsory attendance) monitoring, and direct leave application desk.
          </p>
        </div>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>

      {/* Main Interactive Parent Leave & Attendance Suite */}
      <ParentLeaveManager
        key={child?.id || 'enr-aarav'}
        studentName={childName}
        gradeSection={classLabel}
        rollNo={String(child?.roll_number || '1')}
        classTeacherName={faculty?.full_name || 'Mrs. Sunita Deshmukh'}
      />
    </div>
  );
}
