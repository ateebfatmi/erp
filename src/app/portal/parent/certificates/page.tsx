import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveParentChildContext } from '@/lib/portal/parent-context';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { StudentParentCertificateDesk } from '@/components/modules/certificates/student-parent-certificate-desk';

export const metadata: Metadata = {
  title: 'Child Certificates & Bonafide Issuance | VidyaOS Parent',
  description: 'Access digitally verified institutional certificates, download stamped bonafide documents, or apply for certificates on behalf of your ward.',
};

export default async function ParentCertificatesPage({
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
  const admissionNo = child?.student?.admission_number || 'DPGA/2021/1042';
  const [initialRequests, adminIssued] = await Promise.all([
    repository.getCertificateRequests(auth.tenantId, { enrollmentId }),
    repository.getIssuedCertificates(auth.tenantId, {
      admissionNumber: admissionNo,
      studentName: childName,
    }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-xs">
        <p className="text-xs text-slate-600">
          Viewing certificates for <span className="font-bold text-slate-900">{childName}</span> ({classLabel})
        </p>
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>
      <StudentParentCertificateDesk
        key={enrollmentId}
        userRole="parent"
        studentName={childName}
        enrollmentId={enrollmentId}
        admissionNo={admissionNo}
        classLabel={classLabel}
        initialRequests={initialRequests}
        initialAdminCertificates={adminIssued}
      />
    </div>
  );
}
