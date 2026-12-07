import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { SchoolStoreManager } from '@/components/modules/inventory/school-store-manager';

export const metadata: Metadata = {
  title: 'Campus Bookstore & Uniform Kits | VidyaOS Parent Portal',
  description: 'Reserve prescribed textbook sets, uniform apparel, and lab supplies with official digital counter pickup slips.',
};

export default async function ParentSchoolStorePage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const [{ child, childrenOptions, childName, admissionNumber, compactClassLabel }, storeState] =
    await Promise.all([
      resolveParentChildContext(auth.tenantId, resolved.childId),
      repository.getStoreState(auth.tenantId),
    ]);

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs">
        <p className="text-xs text-slate-600">
          Ordering kits for <span className="font-bold text-slate-900">{childName}</span> ({compactClassLabel} &bull; {admissionNumber})
        </p>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>
      <SchoolStoreManager
        key={child?.id || 'enr-aarav'}
        viewMode="parent"
        currentStudent={{
          admissionNo: admissionNumber,
          studentName: childName,
          gradeClass: compactClassLabel,
        }}
        initialCatalog={storeState.catalog}
        initialOrders={storeState.orders}
      />
    </div>
  );
}
