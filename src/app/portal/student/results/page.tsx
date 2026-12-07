import React from 'react';
import { GraduationCap } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { CbseReportCardView } from '@/components/modules/assessment/cbse-report-card-view';

export default async function StudentResultsPage() {
  const auth = await getVerifiedAuthContext();
  const [enrollments, faculty] = await Promise.all([
    repository.getEnrollments(auth.tenantId),
    resolveActiveFaculty(auth.tenantId),
  ]);
  const enr = enrollments[0];
  const examMarks = enr
    ? await repository.getExamMarksByEnrollment(auth.tenantId, enr.id)
    : [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            My Academic Results & CBSE Report Card
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review your board exam scores, periodic tests, grade points, class rank, and download your official report card.
          </p>
        </div>
      </div>

      {/* Main Interactive Holistic Progress Card */}
      <CbseReportCardView
        role="student"
        enrollmentId={enr?.id}
        studentName={enr?.student?.full_name || 'Aarav Mehta'}
        admissionNumber={enr?.student?.admission_number || 'DPGA/2021/1042'}
        classLabel={`${enr?.class_name || 'Class 10'} - Section ${enr?.section_name || 'A'}`}
        rollNumber={String(enr?.roll_number || '1')}
        examMarks={examMarks}
        classTeacherName={faculty ? `${faculty.full_name} (Class Teacher)` : undefined}
      />
    </div>
  );
}
