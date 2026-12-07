import React from 'react';
import { Bell, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { NoticeboardManager } from '@/components/modules/communication/noticeboard-manager';

export default async function ParentNoticesPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const [{ child, childrenOptions, childName, compactClassLabel, numericGrade }, noticeData] =
    await Promise.all([
      resolveParentChildContext(auth.tenantId, resolved.childId),
      repository.getNotices(auth.tenantId, auth.userId),
    ]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Bell className="h-5 w-5 text-indigo-600" />
            School Circulars & Statutory Notices
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Access official school notifications, exam schedules, gazetted holiday calendars, and digitally submit mandatory advisory acknowledgements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ParentChildSwitcher
            childrenOptions={childrenOptions}
            selectedChildId={child?.id || ''}
          />
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            {childName} ({compactClassLabel})
          </Badge>
        </div>
      </div>

      {/* Noticeboard dynamically scoped to ward grade */}
      <NoticeboardManager
        key={child?.id || 'enr-aarav'}
        role="parent"
        studentGrade={numericGrade}
        initialNotices={noticeData.notices}
        initialAcknowledgedIds={noticeData.acknowledgedIds}
      />
    </div>
  );
}
