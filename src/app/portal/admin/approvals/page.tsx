import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedApprovalsHub } from '@/components/modules/approvals/unified-approvals-hub';

export const metadata: Metadata = {
  title: 'Executive Approvals & Workflow Governance | VidyaOS Admin',
  description: 'Manage inter-departmental pending approvals for staff leaves, fee concessions, capital procurement, and Transfer Certificates.',
};

export default async function AdminApprovalsPage() {
  const auth = await getVerifiedAuthContext();
  const tasks = await repository.getApprovalTasks(auth.tenantId);

  return <UnifiedApprovalsHub initialTab="inbox" initialTasks={tasks} />;
}
