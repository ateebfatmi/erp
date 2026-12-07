import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { FeeConcessionsManager } from '@/components/modules/fees/fee-concessions-manager';

export const metadata: Metadata = {
  title: 'Fee Concessions & Merit Scholarships Desk | VidyaOS Admin',
  description: 'Manage statutory single girl child waivers (CBSE Udaan), sibling discounts, staff ward concessions, and merit scholarships.',
};

export default async function AdminFeeConcessionsPage() {
  const auth = await getVerifiedAuthContext();
  const applications = await repository.getConcessionApplications(auth.tenantId);

  return (
    <div className="max-w-7xl mx-auto">
      <FeeConcessionsManager viewMode="admin" initialApplications={applications} />
    </div>
  );
}
