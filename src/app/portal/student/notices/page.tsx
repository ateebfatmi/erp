import React from 'react';
import { Bell, GraduationCap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { parseNumericGrade } from '@/lib/portal/parent-context';
import { NoticeboardManager } from '@/components/modules/communication/noticeboard-manager';

export default async function StudentNoticesPage() {
  const auth = await getVerifiedAuthContext();
  const [enrollments, noticeData] = await Promise.all([
    repository.getEnrollments(auth.tenantId),
    repository.getNotices(auth.tenantId, auth.userId),
  ]);
  const enr = enrollments[0];
  const classBadge = `${enr?.class_name || 'Class 10'}-${enr?.section_name || 'A'}`;
  const numericGrade = parseNumericGrade(enr?.class_name);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Bell className="h-5 w-5 text-blue-600" />
            School Circulars, Exam Dates & Activities
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Stay informed on pre-board datesheets, sports trial announcements, holiday breaks, and campus events.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 flex items-center gap-1">
            <GraduationCap className="h-3.5 w-3.5" />
            {classBadge} &bull; Roll No. {enr?.roll_number || '1'}
          </Badge>
        </div>
      </div>

      {/* Noticeboard dynamically scoped to enrolled class */}
      <NoticeboardManager
        role="student"
        studentGrade={numericGrade}
        initialNotices={noticeData.notices}
        initialAcknowledgedIds={noticeData.acknowledgedIds}
      />
    </div>
  );
}
