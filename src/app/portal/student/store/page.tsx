import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { SchoolStoreManager } from '@/components/modules/inventory/school-store-manager';

export const metadata: Metadata = {
  title: 'Campus Bookstore & Uniform Kits | VidyaOS Student Portal',
  description: 'Browse prescribed CBSE textbook sets, uniform kits, and laboratory supplies with counter pickup slips.',
};

export default async function StudentStorePage() {
  const auth = await getVerifiedAuthContext();
  const [enrollments, storeState] = await Promise.all([
    repository.getEnrollments(auth.tenantId),
    repository.getStoreState(auth.tenantId),
  ]);
  const enr = enrollments[0];

  const studentName = enr?.student?.full_name || 'Aarav Mehta';
  const admissionNo = enr?.student?.admission_number || 'DPGA/2021/1042';
  const gradeClass = `${enr?.class_name || 'Class 10'}${enr?.section_name || 'A'}`;

  return (
    <div className="space-y-4">
      <div className="bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs">
        <p className="text-xs text-slate-600">
          Campus Store reservations for <span className="font-bold text-slate-900">{studentName}</span> ({gradeClass} &bull; {admissionNo})
        </p>
      </div>
      <SchoolStoreManager
        viewMode="student"
        currentStudent={{
          admissionNo,
          studentName,
          gradeClass,
        }}
        initialCatalog={storeState.catalog}
        initialOrders={storeState.orders}
      />
    </div>
  );
}
