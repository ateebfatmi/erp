import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { AcademicCalendarManager } from '@/components/modules/academics/academic-calendar-manager';

export const metadata: Metadata = {
  title: 'School Academic Calendar & Holidays | VidyaOS Parent',
  description: 'Track school holidays, vacation breaks, term examinations, and PTM slots with .ics calendar export.',
};

export default async function ParentAcademicCalendarPage({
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

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs">
        <p className="text-xs text-slate-600">
          Academic calendar view for <span className="font-bold text-slate-900">{childName}</span> ({classLabel})
        </p>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>
      <AcademicCalendarManager viewMode="parent" />
    </div>
  );
}
