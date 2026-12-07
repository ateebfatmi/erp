import React from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { ParentConsentManager } from '@/components/modules/communication/parent-consent-manager';

export default async function ParentConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const [{ child, childrenOptions, childName, compactClassLabel }, records] = await Promise.all([
    resolveParentChildContext(auth.tenantId, resolved.childId),
    repository.getConsentRecords(auth.tenantId),
  ]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Digital Parental Consent & Excursions Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review upcoming educational field trips, sports camps, and medical screening drives for{' '}
            <span className="font-semibold text-slate-700">{childName} ({compactClassLabel})</span>. Authorize your ward&apos;s participation with verified digital consent.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ParentChildSwitcher
            childrenOptions={childrenOptions}
            selectedChildId={child?.id || ''}
          />
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            POCSO & CBSE Safety Verified
          </Badge>
        </div>
      </div>

      {/* Main Interactive Suite */}
      <ParentConsentManager
        key={child?.id || 'enr-aarav'}
        role="parent"
        studentId={child?.student?.id || 'stu-01'}
        studentName={childName}
        admissionNo={child?.student?.admission_number || 'DPGA/2021/1042'}
        classSection={compactClassLabel}
        rollNo={String(child?.roll_number || '14')}
        initialRecords={records}
      />
    </div>
  );
}
