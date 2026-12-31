import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { RteQuotaManager } from '@/components/modules/admissions/rte-quota-manager';

export const metadata: Metadata = {
  title: 'RTE Act Section 12(1)(c) 25% Quota Desk | VidyaOS Admin',
  description:
    'Manage 25% EWS and Disadvantaged Group admissions, income verification, lottery draw of lots, and state fee reimbursement claims.',
};

export default async function AdminRteQuotaPage() {
  const auth = await getVerifiedAuthContext();
  const initialApplicants = await repository.getRteApplicants(auth.tenantId);

  return (
    <div className="max-w-7xl mx-auto">
      <RteQuotaManager initialApplicants={initialApplicants} />
    </div>
  );
}
