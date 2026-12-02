import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { INITIAL_ADMIT_CARD } from '@/modules/assessment/admit-card';
import { AdmitCardManager } from '@/components/modules/assessment/admit-card-manager';

export default async function StudentAdmitCardPage() {
  const auth = await getVerifiedAuthContext();
  const enrollments = await repository.getEnrollments(auth.tenantId);
  const enr = enrollments[0];

  const candidateName = (enr?.student?.full_name || INITIAL_ADMIT_CARD.candidateName).toUpperCase();
  const gradeClass = enr ? `${enr.class_name || 'Class 10'}-${enr.section_name || 'A'}` : INITIAL_ADMIT_CARD.gradeClass;

  return (
    <div className="space-y-6">
      <AdmitCardManager
        role="student"
        cardData={{
          ...INITIAL_ADMIT_CARD,
          candidateName,
          gradeClass,
          rollNumber: String(enr?.roll_number || INITIAL_ADMIT_CARD.rollNumber),
          gender: enr?.student?.gender === 'female' ? 'FEMALE' : 'MALE',
        }}
      />
    </div>
  );
}
