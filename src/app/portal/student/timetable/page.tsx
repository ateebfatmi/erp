import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { StudentTimetableView } from '@/components/modules/timetable/student-timetable-view';

export default async function StudentTimetablePage() {
  const auth = await getVerifiedAuthContext();
  const enrollments = await repository.getEnrollments(auth.tenantId);
  const enr = enrollments[0];
  const classLabel = `${enr?.class_name || 'Class 10'}-${enr?.section_name || 'A'}`;
  const liveSlots = await repository.getTimetableSlots(auth.tenantId, enr?.section_id || 'sec-10-a');

  return <StudentTimetableView classLabel={classLabel} liveSlots={liveSlots} />;
}
