import React from 'react';
import { HeartPulse, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { StudentHealthManager } from '@/components/modules/health/student-health-manager';

export default async function ParentHealthPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const { child, childrenOptions, childName, classLabel } = await resolveParentChildContext(
    auth.tenantId,
    resolved.childId
  );
  const enrollmentId = child?.id || 'enr-aarav';
  const healthState = await repository.getHealthState(auth.tenantId, enrollmentId);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-rose-600" />
            Child Medical & Health Records
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            CBSE Health & Physical Activity Card records, infirmary OPD visits, and sports exemptions for <span className="font-semibold text-slate-700">{childName}</span> ({classLabel}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ParentChildSwitcher
            childrenOptions={childrenOptions}
            selectedChildId={child?.id || ''}
          />
          <Badge className="bg-rose-100 text-rose-800 border-rose-200 flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            School Clinic Connected
          </Badge>
        </div>
      </div>

      {/* Main Interactive Suite */}
      <StudentHealthManager
        key={enrollmentId}
        role="parent"
        studentId={enrollmentId}
        studentName={childName}
        admissionNo={child?.student?.admission_number || 'DPGA/2021/1042'}
        gradeSection={classLabel}
        bloodGroup={child?.student?.blood_group || 'B+'}
        dob={child?.student?.dob || '2010-04-14'}
        gender={child?.student?.gender === 'female' ? 'FEMALE' : 'MALE'}
        initialHealthCard={healthState.cards[0]}
        initialVisits={healthState.visits}
      />
    </div>
  );
}
