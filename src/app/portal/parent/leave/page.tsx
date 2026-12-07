import React from 'react';
import { Calendar, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { repository } from '@/lib/database/repository';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { ParentLeaveManager } from '@/components/modules/attendance/parent-leave-manager';

export default async function ParentLeavePage({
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
  const enrollmentId = child?.id || 'enr-aarav';
  const initialRequests = await repository.getLeaveRequests(auth.tenantId, {
    enrollmentId,
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-600" />
            Student Absence & Leave Application Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Apply for medical and casual leaves for <span className="font-semibold text-slate-700">{childName}</span> ({classLabel}), track approval status, and monitor CBSE Rule 13 minimum 75% examination eligibility in real time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ParentChildSwitcher
            childrenOptions={childrenOptions}
            selectedChildId={child?.id || ''}
          />
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            CBSE Rule 13 Protected
          </Badge>
        </div>
      </div>

      {/* Main Interactive Suite */}
      <ParentLeaveManager
        key={enrollmentId}
        studentId={enrollmentId}
        studentName={childName}
        gradeSection={classLabel}
        rollNo={String(child?.roll_number || '1')}
        classTeacherName={faculty?.full_name || 'Mrs. Sunita Deshmukh'}
        initialRequests={initialRequests}
      />
    </div>
  );
}
