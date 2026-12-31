import React from 'react';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { UnifiedExamHub } from '@/components/modules/assessment/unified-exam-hub';

export default async function ExamsPage() {
  const auth = await getVerifiedAuthContext();
  const [examTerms, enrollments, initialQuestions, initialLocCandidates, initialHpc] =
    await Promise.all([
      repository.getExamTerms(auth.tenantId),
      repository.getEnrollments(auth.tenantId),
      repository.getQuestionBank(auth.tenantId),
      repository.getBoardLocCandidates(auth.tenantId),
      repository.getHolisticProgressCard(auth.tenantId),
    ]);

  // Sample student: Aarav Mehta
  const sampleStudent = enrollments[0];
  const marks = sampleStudent
    ? await repository.getExamMarksByEnrollment(auth.tenantId, sampleStudent.id)
    : [];

  return (
    <UnifiedExamHub
      initialTab="grading"
      examTerms={examTerms}
      sampleStudent={sampleStudent}
      marks={marks}
      initialQuestions={initialQuestions}
      initialLocCandidates={initialLocCandidates}
      initialHpc={initialHpc}
    />
  );
}
