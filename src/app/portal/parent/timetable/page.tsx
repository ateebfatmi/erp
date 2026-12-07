import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { StudentTimetableView } from '@/components/modules/timetable/student-timetable-view';

export default async function ParentTimetablePage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const { child, childrenOptions, childName, classLabel, compactClassLabel } =
    await resolveParentChildContext(auth.tenantId, resolved.childId);
  const liveSlots = await repository.getTimetableSlots(auth.tenantId, child?.section_id || 'sec-10-a');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs no-print">
        <p className="text-xs text-slate-600">
          Weekly class timetable for <span className="font-bold text-slate-900">{childName}</span> ({classLabel})
        </p>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>
      <StudentTimetableView
        key={child?.id || 'enr-aarav'}
        classLabel={compactClassLabel}
        liveSlots={liveSlots}
      />
    </div>
  );
}
