import React from 'react';
import { AuditConsole } from '@/components/modules/platform/audit-console';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { buildTenantAuditEvents } from '@/modules/security/dpdp-compliance';

export default async function PlatformAuditPage() {
  const [transactions, enrollments, employees] = await Promise.all([
    repository.getFeeTransactions(MOCK_TENANT.id),
    repository.getEnrollments(MOCK_TENANT.id),
    repository.getEmployees(MOCK_TENANT.id),
  ]);

  const liveEvents = buildTenantAuditEvents({
    tenantId: MOCK_TENANT.slug,
    tenantName: MOCK_TENANT.name,
    transactions,
    enrollments,
    employees,
  });

  return <AuditConsole initialEvents={liveEvents} />;
}
