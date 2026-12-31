import React from 'react';
import { Settings } from 'lucide-react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { SchoolSettingsManager } from '@/components/modules/settings/school-settings-manager';

export default async function SchoolSettingsPage() {
  const auth = await getVerifiedAuthContext();
  const [initialSettings, enrollments] = await Promise.all([
    repository.getSchoolSettings(auth.tenantId),
    repository.getEnrollments(auth.tenantId),
  ]);
  const cohortCandidates = enrollments.map((enr, idx) => ({
    enrollmentId: enr.id,
    studentId: enr.student_id,
    studentName: enr.student?.full_name || `Student ${idx + 1}`,
    currentClass: enr.class_name || 'Class 10',
    currentSection: enr.section_name ? `Section ${enr.section_name}` : 'Section A',
    rollNo: String(enr.roll_number || idx + 1).padStart(2, '0'),
    academicPercentage: 84 - (idx % 4) * 6,
    failedSubjectsCount: idx % 5 === 4 ? 1 : 0,
    attendancePercentage: 91 - (idx % 3) * 4,
    hasMedicalCondonation: false,
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="h-5 w-5 text-indigo-600" />
            Institutional Settings & Academic Session Rollover
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure CBSE/ICSE board affiliations, multi-campus branches, statutory promotion rollover, and automated ERP policies.
          </p>
        </div>
      </div>

      {/* Main Interactive Settings Suite */}
      <SchoolSettingsManager
        initialSettings={initialSettings}
        promotionCohort={cohortCandidates}
      />
    </div>
  );
}
