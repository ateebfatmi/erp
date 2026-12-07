import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { resolveActiveFaculty } from '@/lib/portal/faculty-context';
import { TeacherTimetableView } from '@/components/modules/timetable/teacher-timetable-view';

export default async function TeacherTimetablePage() {
  const auth = await getVerifiedAuthContext();
  const [faculty, liveSlots] = await Promise.all([
    resolveActiveFaculty(auth.tenantId),
    repository.getTimetableSlots(auth.tenantId),
  ]);

  return (
    <TeacherTimetableView
      teacherName={faculty?.full_name || 'Mrs. Sunita Deshmukh'}
      liveSlots={liveSlots}
    />
  );
}
