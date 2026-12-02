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
  const studentName = enrollments[0]?.student?.full_name || 'Aarav Mehta';

  return <StudentParentCertificateDesk userRole="student" studentName={studentName} />;
}
