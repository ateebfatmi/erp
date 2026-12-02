import React from 'react';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Sparkles, FileText } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { CbtExamRunner } from '@/components/modules/assessment/cbt-exam-runner';
import { StudentAssignmentManager } from '@/components/modules/academics/student-assignment-manager';

export default async function StudentHomeworkPage() {
  const auth = await getVerifiedAuthContext();
  const enrollments = await repository.getEnrollments(auth.tenantId);
  const enr = enrollments[0];
  const classBadge = enr ? `${enr.class_name || 'Class 10'}-${enr.section_name || 'A'}` : 'Class 10-A';

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600" />
            Digital Assignments, Homework &amp; CBT Assessment Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Submit coursework solutions, access teacher instructions and evaluated feedback, and practice timed Computer-Based Tests (CBT).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-blue-100 text-blue-800 border-blue-200">
            {classBadge} &bull; {enr?.student?.full_name || 'Student Portal'}
          </Badge>
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
            Auto-Grading Live
          </Badge>
        </div>
      </div>

      {/* Coursework & Assignment Submissions */}
      <div>
        <h2 className="text-sm font-bold text-slate-800 mb-3 uppercase tracking-wide flex items-center gap-2">
          <FileText className="h-4 w-4 text-blue-600" />
          Active Subject Assignments & Lab Coursework
        </h2>
        <StudentAssignmentManager />
      </div>

      {/* Online CBT Test Section */}
      <div className="pt-4 border-t border-slate-200">
        <h2 className="text-sm font-bold text-slate-800 mb-3 uppercase tracking-wide flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          Scheduled Computer-Based Practice Exam (CBT)
        </h2>
        <CbtExamRunner />
      </div>
    </div>
  );
}
