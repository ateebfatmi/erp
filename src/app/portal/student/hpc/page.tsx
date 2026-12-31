import React from 'react';
import { Sparkles, Award } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { HolisticProgressManager } from '@/components/modules/assessment/holistic-progress-manager';

export default async function StudentHpcPage() {
  const auth = await getVerifiedAuthContext();
  const enrollments = await repository.getEnrollments(auth.tenantId);
  const enr = enrollments[0];
  const studentName = enr?.student?.full_name || 'Aarav Mehta';
  const gradeSection = enr ? `${enr.class_name || 'Class 10'}-${enr.section_name || 'A'}` : 'Class 10-A';
  const admissionNo = enr?.student?.admission_number || 'DPGA/2021/1042';
  const initialHpc = await repository.getHolisticProgressCard(
    auth.tenantId,
    admissionNo,
    studentName,
    gradeSection
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            My 360° Holistic Progress Card (HPC)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Submit your self-reflection voice, review peer appreciation, and track 21st-century competency levels for{' '}
            <span className="font-semibold text-slate-800">{studentName}</span> ({gradeSection}).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 flex items-center gap-1">
            <Award className="h-3 w-3" />
            NEP 2020 Multi-Dimensional
          </Badge>
        </div>
      </div>

      {/* Main Interactive Suite */}
      <HolisticProgressManager
        role="student"
        studentName={studentName}
        gradeSection={gradeSection}
        admissionNo={admissionNo}
        initialHpc={initialHpc}
      />
    </div>
  );
}
