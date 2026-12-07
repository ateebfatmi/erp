import React from 'react';
import { CreditCard, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { CanteenManager } from '@/components/modules/facilities/canteen-manager';

export default async function ParentCanteenPage({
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
  const state = await repository.getCanteenState(auth.tenantId, enrollmentId, childName, classLabel);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            Smart ID Card Canteen Wallet & Nutrition Portal
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage cashless canteen balance and allergen limits for <span className="font-semibold text-slate-700">{childName}</span> ({classLabel}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ParentChildSwitcher
            childrenOptions={childrenOptions}
            selectedChildId={child?.id || ''}
          />
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            RFID Smart Card Enabled
          </Badge>
        </div>
      </div>

      {/* Main Interactive Suite */}
      <CanteenManager
        key={enrollmentId}
        role="parent"
        studentId={enrollmentId}
        studentName={childName}
        classSection={classLabel}
        initialWallet={state.wallet}
        initialTransactions={state.transactions}
      />
    </div>
  );
}
