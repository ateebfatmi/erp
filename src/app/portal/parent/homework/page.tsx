import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { ParentHomeworkTracker } from '@/components/modules/homework/parent-homework-tracker';

export const metadata: Metadata = {
  title: 'Child Homework & Progress Tracker | VidyaOS Parent',
  description: 'Track daily subject coursework, deadlines, submission status, and evaluated marks for your ward.',
};

export default async function ParentHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const { child, childrenOptions, childName, classLabel } = await resolveParentChildContext(
    auth.tenantId,
    resolved.childId
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs">
        <p className="text-xs text-slate-600">
          Homework tracker for <span className="font-bold text-slate-900">{childName}</span> ({classLabel})
        </p>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>
      <ParentHomeworkTracker
        key={child?.id || 'enr-aarav'}
        childName={childName}
        className={classLabel}
      />
    </div>
  );
}
