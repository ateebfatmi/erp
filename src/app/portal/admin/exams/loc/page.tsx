import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedExamHub } from '@/components/modules/assessment/unified-exam-hub';

export default async function AdminBoardLOCPage() {
  const auth = await getVerifiedAuthContext();
  const [initialLocCandidates, initialQuestions, initialHpc] = await Promise.all([
    repository.getBoardLocCandidates(auth.tenantId),
    repository.getQuestionBank(auth.tenantId),
    repository.getHolisticProgressCard(auth.tenantId),
  ]);
  return (
    <UnifiedExamHub
      initialTab="loc"
      initialLocCandidates={initialLocCandidates}
      initialQuestions={initialQuestions}
      initialHpc={initialHpc}
    />
  );
}
