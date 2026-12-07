import React from 'react';
import { Award } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { CbseReportCardView } from '@/components/modules/assessment/cbse-report-card-view';

export default async function ParentReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const [{ child, childrenOptions, childName, admissionNumber, classLabel }, faculty] = await Promise.all([
    resolveParentChildContext(auth.tenantId, resolved.childId),
    resolveActiveFaculty(auth.tenantId),
  ]);
  const examMarks = child
    ? await repository.getExamMarksByEnrollment(auth.tenantId, child.id)
    : [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Award className="h-5 w-5 text-indigo-600" />
            Student Academic Progress & Term Report Card
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Official CBSE Term Evaluation for <span className="font-semibold text-slate-700">{childName}</span> ({classLabel}) — Scholastic 9-Point Grades, Co-Scholastic Assessments, and Principal Endorsement.
          </p>
        </div>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>

      {/* Main Interactive Holistic Progress Card */}
      <CbseReportCardView
        key={child?.id || 'enr-aarav'}
        role="parent"
        enrollmentId={child?.id}
        studentName={childName}
        admissionNumber={admissionNumber}
        classLabel={classLabel}
        rollNumber={String(child?.roll_number || '1')}
        examMarks={examMarks}
        classTeacherName={faculty ? `${faculty.full_name} (Class Teacher)` : undefined}
      />
    </div>
  );
}
