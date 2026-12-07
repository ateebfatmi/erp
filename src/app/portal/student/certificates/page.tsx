import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { StudentParentCertificateDesk } from '@/components/modules/certificates/student-parent-certificate-desk';

export const metadata: Metadata = {
  title: 'My Issued Certificates & Bonafide | VidyaOS Student',
  description: 'View, verify, and download institutional bonafide, merit, and character certificates, or apply for new official credentials.',
};

export default async function StudentCertificatesPage() {
  const auth = await getVerifiedAuthContext();
  const enrollments = await repository.getEnrollments(auth.tenantId);
  const enr = enrollments[0];
  const enrollmentId = enr?.id || 'enr-aarav';
  const studentName = enr?.student?.full_name || 'Aarav Mehta';
  const admissionNo = enr?.student?.admission_number || 'DPGA/2021/1042';
  const classLabel = `${enr?.class_name || 'Class 10'} - Section ${enr?.section_name || 'A'}`;
  const [initialRequests, adminIssued] = await Promise.all([
    repository.getCertificateRequests(auth.tenantId, { enrollmentId }),
    repository.getIssuedCertificates(auth.tenantId, {
      admissionNumber: admissionNo,
      studentName,
    }),
  ]);

  return (
    <StudentParentCertificateDesk
      userRole="student"
      studentName={studentName}
      enrollmentId={enrollmentId}
      admissionNo={admissionNo}
      classLabel={classLabel}
      initialRequests={initialRequests}
      initialAdminCertificates={adminIssued}
    />
  );
}
