import React from 'react';
import { Award } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import type { ExamMark } from '@/lib/database/types';
import { TeacherMarksEntry } from '@/components/modules/assessment/teacher-marks-entry';

export default async function TeacherMarksPage() {
  const auth = await getVerifiedAuthContext();
  const sectionEnrollments = await repository.getEnrollments(auth.tenantId, {
    sectionId: 'sec-10-a',
  });
  const enrollments =
    sectionEnrollments.length > 0
      ? sectionEnrollments
      : await repository.getEnrollments(auth.tenantId);

  const marksPerStudent = await Promise.all(
    enrollments.map((enr) => repository.getExamMarksByEnrollment(auth.tenantId, enr.id))
  );
  const initialMarks: ExamMark[] = marksPerStudent.flat();

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Award className="h-5 w-5 text-indigo-600" />
            CBSE Examination Marks &amp; Internal Assessment Studio
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Grade 10-A &bull; Enter Periodic Tests, Portfolios, Practical Enrichment, and Annual Theory Marks with live repository sync.
          </p>
        </div>
      </div>

      {/* Main Interactive Teacher Marks Entry Matrix */}
      <TeacherMarksEntry initialEnrollments={enrollments} initialMarks={initialMarks} />
    </div>
  );
}
