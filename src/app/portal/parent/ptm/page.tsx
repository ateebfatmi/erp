import React from 'react';
import { Users } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { PtmScheduler } from '@/components/modules/academics/ptm-scheduler';

export default async function ParentPtmPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const [{ child, childrenOptions, childName, classLabel }, slots, faculty] = await Promise.all([
    resolveParentChildContext(auth.tenantId, resolved.childId),
    repository.getPtmSlots(auth.tenantId),
    resolveActiveFaculty(auth.tenantId),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-600" />
            Parent-Teacher Meeting (PTM) Appointment Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Book 15-minute one-on-one consultation slots for <span className="font-semibold text-slate-700">{childName}</span> ({classLabel}). Real-time conflict protection and agenda logging.
          </p>
        </div>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>

      <PtmScheduler
        key={child?.id || 'enr-aarav'}
        role="parent"
        studentId={child?.id || 'enr-aarav'}
        studentName={childName}
        studentRollNo={String(child?.roll_number || '14')}
        classLabel={classLabel}
        teacherName={faculty?.full_name || 'Mrs. Sunita Deshmukh'}
        initialSlots={slots}
      />
    </div>
  );
}
