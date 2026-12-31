import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { StudentCareerView } from '@/components/modules/academics/student-career-view';
import type { StudentAcademicScores } from '@/modules/academics/stream-selection';

function subjectPercentage(
  marks: Awaited<ReturnType<typeof repository.getExamMarksByEnrollment>>,
  keyword: string,
  fallback: number
): number {
  const match = marks.find((m) => (m.subject_name || '').toLowerCase().includes(keyword));
  if (!match) return fallback;
  const max = match.max_marks || 80;
  const obtained = match.is_absent ? 0 : match.marks_obtained;
  return max > 0 ? Math.round((obtained / max) * 100) : fallback;
}

export default async function StudentCareerPage() {
  const auth = await getVerifiedAuthContext();
  const [enrollments, careerProfiles] = await Promise.all([
    repository.getEnrollments(auth.tenantId),
    repository.getCareerProfiles(auth.tenantId),
  ]);
  const enr = enrollments[0];
  const marks = enr ? await repository.getExamMarksByEnrollment(auth.tenantId, enr.id) : [];

  const math = subjectPercentage(marks, 'math', 88);
  const science = subjectPercentage(marks, 'scien', 84);
  const english = subjectPercentage(marks, 'english', 90);
  const socialScience = subjectPercentage(marks, 'social', 82);
  const aggregatePercent = Number(((math + science + english + socialScience) / 4).toFixed(1));

  const scores: StudentAcademicScores = {
    math,
    science,
    english,
    socialScience,
    aggregatePercent,
  };

  return (
    <StudentCareerView
      studentName={enr?.student?.full_name || 'Aarav Mehta'}
      scores={scores}
      initialCareerStudents={careerProfiles}
    />
  );
}
