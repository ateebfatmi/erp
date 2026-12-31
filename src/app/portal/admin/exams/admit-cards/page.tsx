import React from 'react';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedExamHub } from '@/components/modules/assessment/unified-exam-hub';

export default async function AdminAdmitCardsPage() {
  const auth = await getVerifiedAuthContext();
  const [initialQuestions, initialLocCandidates, initialHpc] = await Promise.all([
    repository.getQuestionBank(auth.tenantId),
    repository.getBoardLocCandidates(auth.tenantId),
    repository.getHolisticProgressCard(auth.tenantId),
  ]);
  return (
    <UnifiedExamHub
      initialTab="admit-cards"
      initialQuestions={initialQuestions}
      initialLocCandidates={initialLocCandidates}
      initialHpc={initialHpc}
    />
  );
}
