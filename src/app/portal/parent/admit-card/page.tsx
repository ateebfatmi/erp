import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { INITIAL_ADMIT_CARD } from '@/modules/assessment/admit-card';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { AdmitCardManager } from '@/components/modules/assessment/admit-card-manager';

export default async function ParentAdmitCardPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const { child, childrenOptions, childName, compactClassLabel, classLabel } =
    await resolveParentChildContext(auth.tenantId, resolved.childId);

  const surname = childName.split(' ').slice(1).join(' ') || 'Mehta';
  const isDefaultChild = (child?.id || 'enr-aarav') === 'enr-aarav';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs no-print">
        <p className="text-xs text-slate-600">
          Admit card desk for <span className="font-bold text-slate-900">{childName}</span> ({classLabel})
        </p>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>
      <AdmitCardManager
        key={child?.id || 'enr-aarav'}
        role="parent"
        cardData={{
          ...INITIAL_ADMIT_CARD,
          candidateName: childName.toUpperCase(),
          fatherName: isDefaultChild ? 'Rajesh Mehta' : `Shri ${surname}`,
          motherName: isDefaultChild ? 'Sunita Mehta' : `Smt. ${surname}`,
          gradeClass: compactClassLabel,
          rollNumber: String(child?.roll_number || INITIAL_ADMIT_CARD.rollNumber),
          gender: child?.student?.gender === 'female' ? 'FEMALE' : 'MALE',
          cwsnConcessions: isDefaultChild ? INITIAL_ADMIT_CARD.cwsnConcessions : undefined,
        }}
      />
    </div>
  );
}
