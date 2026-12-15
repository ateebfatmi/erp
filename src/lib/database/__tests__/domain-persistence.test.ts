import { describe, it, expect, afterEach } from 'vitest';
import { repository } from '../repository';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '../domain-persistence';

describe('PostgreSQL Domain Persistence & Cold-Start Hydration', () => {
  afterEach(() => {
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('survives complete in-memory cache wipe across operational ERP modules', async () => {
    const dbRows = new Map<string, unknown>();
    const externalDbAdapter: DomainPersistenceAdapter = {
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    };

    setDomainPersistenceAdapter(externalDbAdapter);
    const tenantId = `tenant-persist-${Date.now()}`;

    await repository.saveSchoolSettings(tenantId, {
      schoolName: 'Cold Start Resilient Academy',
      affiliationNo: '9988776',
    });
    const nd = await repository.initiateNoDuesClearanceRecord(tenantId, {
      studentId: 'std-cold-1',
      studentName: 'Siddharth Joshi',
      admissionNo: 'CS-2026-01',
      gradeSection: 'Class 11-B',
      fatherName: 'Harish Joshi',
      withdrawalReason: 'Transfer',
    });
    const dispatchRes = await repository.sendManualDispatchRecord(tenantId, {
      channel: 'SMS',
      recipientPhone: '+91 98111 22334',
      recipientName: 'Harish Joshi',
      studentName: 'Siddharth Joshi',
      content: 'Test dispatch queue status',
    });
    expect(dispatchRes.created.status).toBe('QUEUED');

    await repository.submitCbtAttempt(tenantId, 'std-cold-1', {
      q1: 'CaCO3',
      q2: 'Between F and Center of Curvature (C)',
      q3: 'True',
      q4: 'Salivary Amylase',
      q5: 'True',
    });

    // Simulate serverless cold start by wiping all in-memory Maps
    repository.clearMemoryCacheForTests();

    const hydratedSettings = await repository.getSchoolSettings(tenantId);
    expect(hydratedSettings.schoolName).toBe('Cold Start Resilient Academy');
    expect(hydratedSettings.affiliationNo).toBe('9988776');

    const hydratedNoDues = await repository.getNoDuesClearances(tenantId);
    expect(hydratedNoDues.some((c) => c.clearanceId === nd.created.clearanceId)).toBe(true);

    const hydratedDispatch = await repository.getDispatchLogs(tenantId);
    expect(hydratedDispatch.some((d) => d.id === dispatchRes.created.id)).toBe(true);

    const hydratedCbt = await repository.getLatestCbtResult(tenantId, 'std-cold-1');
    expect(hydratedCbt?.netScore).toBe(20);
  });
});
