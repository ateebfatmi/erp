import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { ParentHomeworkTracker, type WardHomework } from '@/components/modules/homework/parent-homework-tracker';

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
  const [{ child, childrenOptions, childName, classLabel }, hwRecords] = await Promise.all([
    resolveParentChildContext(auth.tenantId, resolved.childId),
    repository.getHomeworkAssignments(auth.tenantId),
  ]);
  const childId = child?.id || 'enr-aarav';
  const signOffState = await repository.getHomeworkSignOffState(auth.tenantId, childId);

  const mapped: WardHomework[] = hwRecords.map((r) => {
    const sub = r.submissions_by_enrollment[childId];
    return {
      id: r.id,
      subject: r.subject,
      subjectCode: r.subject_code,
      title: r.title,
      teacherName: r.teacher_name,
      assignedDate: r.assigned_date,
      dueDate: r.due_date,
      maxMarks: r.max_marks,
      marksObtained: sub?.marks_obtained,
      status: sub?.status || 'pending',
      submissionDate: sub?.submitted_at,
      instructions: r.description,
      teacherFeedback: sub?.feedback,
      parentAcknowledged:
        signOffState.acknowledgedIds.includes(r.id) ||
        Boolean(sub?.status && sub.status !== 'pending'),
    };
  });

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
        childId={childId}
        childName={childName}
        className={classLabel}
        initialAssignments={mapped}
        initialSignedTimestamp={signOffState.signedAt}
      />
    </div>
  );
}
