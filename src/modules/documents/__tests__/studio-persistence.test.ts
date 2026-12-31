import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  issueDocumentDispatchAction,
  revokeDocumentDispatchAction,
} from '../actions';
import { verifyCertificate } from '../dispatch';

function attachMemoryAdapter() {
  const dbRows = new Map<string, unknown>();
  const adapter: DomainPersistenceAdapter = {
    async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
      const val = dbRows.get(`${tenantId}:${domainKey}`);
      return val === undefined ? null : (structuredClone(val) as T);
    },
    async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
      dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
    },
  };
  setDomainPersistenceAdapter(adapter);
}

describe('Document Studio Dispatch & Revocation Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists issued certificates and revocations across cold starts with RBAC checks', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const blocked = await issueDocumentDispatchAction({
      documentType: 'BONAFIDE',
      studentOrStaffId: 'enr-aarav',
      recipientName: 'Aarav Mehta',
      admissionOrEmployeeNo: 'DPGA/2021/1042',
      className: 'Class 10-A',
      academicSession: '2025-26',
      issuedBy: 'Unauthorized Student',
      reasonOrRemarks: 'Test',
    });
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const issued = await issueDocumentDispatchAction({
      documentType: 'BONAFIDE',
      studentOrStaffId: 'enr-aarav',
      recipientName: 'Aarav Mehta',
      admissionOrEmployeeNo: 'DPGA/2021/1042',
      className: 'Class 10-A',
      academicSession: '2025-26',
      issuedBy: 'Dr. S. Mukherjee (Principal)',
      reasonOrRemarks: 'Scholarship Renewal Verification',
    });
    expect(issued.success).toBe(true);
    const created = issued.created!;
    expect(verifyCertificate(issued.records!, created.verificationCode).valid).toBe(true);

    const revoked = await revokeDocumentDispatchAction({
      recordId: created.id,
      reason: 'Superseded by updated session certificate',
    });
    expect(revoked.success).toBe(true);
    expect(verifyCertificate(revoked.records!, created.verificationCode).valid).toBe(false);

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getDocumentDispatchRecords(tenantId);
    const persisted = reloaded.find((r) => r.id === created.id);
    expect(persisted?.status).toBe('REVOKED');
    expect(persisted?.revocationReason).toBe('Superseded by updated session certificate');
  });
});
