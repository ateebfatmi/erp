import React from 'react';
import { HeartPulse, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { StudentHealthManager } from '@/components/modules/health/student-health-manager';

export default async function StudentHealthPage() {
  const auth = await getVerifiedAuthContext();
  const enrollments = await repository.getEnrollments(auth.tenantId);
  const enr = enrollments[0];
  const enrollmentId = enr?.id || 'enr-aarav';
  const healthState = await repository.getHealthState(auth.tenantId, enrollmentId);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-rose-600" />
            My Health & Wellness Card
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Access your CBSE Health and Physical Activity Card, check infirmary treatment history, and review health metrics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge className="bg-rose-100 text-rose-800 border-rose-200 flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            Annual Health Certified
          </Badge>
        </div>
      </div>

      {/* Main Interactive Suite */}
      <StudentHealthManager
        role="student"
        studentId={enrollmentId}
        studentName={enr?.student?.full_name || 'Aarav Mehta'}
        admissionNo={enr?.student?.admission_number || 'DPGA/2021/1042'}
        gradeSection={`${enr?.class_name || 'Class 10'}-${enr?.section_name || 'A'}`}
        bloodGroup={enr?.student?.blood_group || 'B+'}
        dob={enr?.student?.dob || '2010-04-14'}
        gender={enr?.student?.gender === 'female' ? 'FEMALE' : 'MALE'}
        initialHealthCard={healthState.cards[0]}
        initialVisits={healthState.visits}
      />
    </div>
  );
}
