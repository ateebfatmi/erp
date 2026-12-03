'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Users } from 'lucide-react';
import type { ChildOption } from '@/lib/portal/parent-context';

export function ParentChildSwitcher({
  childrenOptions,
  selectedChildId,
}: {
  childrenOptions: ChildOption[];
  selectedChildId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  if (childrenOptions.length === 0) return null;

  return (
    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs max-w-full min-w-0">
      <Users className="h-3.5 w-3.5 text-blue-600 shrink-0" />
      <span className="text-slate-500 font-medium hidden sm:inline">Ward:</span>
      <select
        value={selectedChildId}
        onChange={(e) => {
          const next = e.target.value;
          const targetPath = pathname && pathname.startsWith('/portal/parent') ? pathname : '/portal/parent';
          router.push(`${targetPath}?childId=${encodeURIComponent(next)}`);
        }}
        className="bg-transparent font-bold text-slate-900 text-xs focus:outline-none cursor-pointer min-w-0 max-w-full truncate"
        aria-label="Switch active ward"
      >
        {childrenOptions.map((opt) => (
          <option key={opt.enrollmentId} value={opt.enrollmentId}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
