import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { StudentIdCardView } from '@/components/modules/students/student-id-card-view';

export default async function StudentIdCardPage() {
  const auth = await getVerifiedAuthContext();
  const [tenant, enrollments] = await Promise.all([
    repository.getTenantBySlug(auth.tenantId),
    repository.getEnrollments(auth.tenantId),
  ]);
  const enr = enrollments[0];

  return (
    <div className="space-y-6">
      <StudentIdCardView
        studentName={enr?.student?.full_name || 'Aarav Mehta'}
        admissionNo={enr?.student?.admission_number || 'DPGA/2021/1042'}
        gradeClass={enr?.class_name || 'Class 10'}
        section={enr?.section_name || 'A'}
        rollNo={String(enr?.roll_number || '1')}
        dob={enr?.student?.dob || '2010-08-14'}
        bloodGroup={enr?.student?.blood_group || 'B+'}
        schoolName={(tenant?.name || 'DELHI PUBLIC GLOBAL ACADEMY').toUpperCase()}
        affiliationNo={tenant?.affiliation_number || 'CBSE/AFF/2130894'}
      />
    </div>
  );
}
