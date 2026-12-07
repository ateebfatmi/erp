import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedHomeworkHub } from '@/components/modules/homework/unified-homework-hub';

export const metadata: Metadata = {
  title: 'Homework, Assignments & Continuous Evaluation | VidyaOS Admin',
  description: 'Manage institutional homework assignments, student digital submissions, formative rubrics, and evaluation grading.',
};

export default async function AdminHomeworkPage() {
  const auth = await getVerifiedAuthContext();
  const records = await repository.getHomeworkAssignments(auth.tenantId);
  const initialAssignments = records.map((r) => ({
    id: r.id,
    title: r.title,
    className: r.class_name,
    subject: r.subject,
    assignedDate: r.assigned_date,
    dueDate: r.due_date,
    maxMarks: r.max_marks,
    totalStudents: r.total_students,
    submittedCount: r.submitted_count,
    evaluatedCount: r.evaluated_count,
    description: r.description,
    status: r.status,
  }));

  return <UnifiedHomeworkHub initialTab="roster" role="admin" initialAssignments={initialAssignments} />;
}
