import React from 'react';
import { AdminSecurityDesk } from '@/components/modules/security/admin-security-desk';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { buildTenantAuditEvents } from '@/modules/security/dpdp-compliance';

export default async function AdminSecurityPage() {
  const auth = await getVerifiedAuthContext();
  const [
    transactions,
    enrollments,
    employees,
    safetyIncidents,
    safetyChecklist,
    gateState,
    disasterState,
  ] = await Promise.all([
    repository.getFeeTransactions(auth.tenantId),
    repository.getEnrollments(auth.tenantId),
    repository.getEmployees(auth.tenantId),
    repository.getSafetyIncidents(auth.tenantId),
    repository.getSafetyAuditChecklist(auth.tenantId),
    repository.getSecurityGateState(auth.tenantId),
    repository.getDisasterManagementState(auth.tenantId),
  ]);

  const auditEvents = buildTenantAuditEvents({
    tenantId: auth.tenantId,
    tenantName: MOCK_TENANT.name,
    transactions,
    enrollments,
    employees,
  });

  return (
    <div className="space-y-6">
      <AdminSecurityDesk
        auditEvents={auditEvents}
        initialSafetyIncidents={safetyIncidents}
        initialSafetyChecklist={safetyChecklist}
        initialVisitors={gateState.visitors}
        initialGatepasses={gateState.gatepasses}
        initialDisasterState={disasterState}
      />
    </div>
  );
}
