import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { CareerCounselingManager } from '@/components/modules/academics/career-counseling-manager';

export default async function AdminCareerGuidancePage() {
  const auth = await getVerifiedAuthContext();
  const initialStudents = await repository.getCareerProfiles(auth.tenantId);

  return (
    <div className="space-y-6">
      <CareerCounselingManager role="admin" initialStudents={initialStudents} />
    </div>
  );
}
