import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { repository } from '@/lib/database/repository';
import { TeacherCpdManager } from '@/components/modules/staff/teacher-cpd-manager';

export default async function TeacherCpdPage() {
  const auth = await getVerifiedAuthContext();
  const [faculty, initialRecords] = await Promise.all([
    resolveActiveFaculty(auth.tenantId),
    repository.getCpdRecords(auth.tenantId),
  ]);

  return (
    <div className="space-y-6">
      <TeacherCpdManager
        role="teacher"
        initialRecords={initialRecords}
        currentTeacherId={faculty?.id || 'tch-01'}
        currentTeacherName={faculty?.full_name || 'Mrs. Sunita Deshmukh'}
      />
    </div>
  );
}
