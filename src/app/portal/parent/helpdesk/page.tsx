import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { ParentHelpdeskClient } from '@/components/modules/communication/parent-helpdesk-client';

export default async function ParentHelpdeskPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const [{ child, childrenOptions, childName, classLabel }, tickets, safetyIncidents] =
    await Promise.all([
      resolveParentChildContext(auth.tenantId, resolved.childId),
      repository.getGrievanceTickets(auth.tenantId),
      repository.getSafetyIncidents(auth.tenantId),
    ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs">
        <p className="text-xs text-slate-600">
          Guardian grievance desk for <span className="font-bold text-slate-900">{childName}</span> ({classLabel})
        </p>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>
      <ParentHelpdeskClient
        key={child?.id || 'enr-aarav'}
        studentName={childName}
        initialTickets={tickets}
        initialSafetyIncidents={safetyIncidents}
      />
    </div>
  );
}
