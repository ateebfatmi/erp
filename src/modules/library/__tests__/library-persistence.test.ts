import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  issueLibraryLoanAction,
  renewLibraryLoanAction,
  reserveStudentLibraryBookAction,
  returnLibraryLoanAction,
} from '../actions';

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

describe('Cross-Portal Library Circulation & Student Reservation Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('syncs student book reservation to Admin Circulation and enforces RBAC on issue/return', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    // Student reserves available copy of cat-2
    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const initial = await repository.getLibraryCirculationState(tenantId);
    const cat2CopiesBefore = initial.catalog.find((b) => b.id === 'cat-2')!.availableCopies;

    const reserveRes = await reserveStudentLibraryBookAction({
      bookId: 'cat-2',
      borrowerName: 'Aarav Mehta',
      borrowerCode: 'DPGA/2021/1042',
    });
    expect(reserveRes.success).toBe(true);
    expect(reserveRes.state?.catalog.find((b) => b.id === 'cat-2')?.availableCopies).toBe(
      cat2CopiesBefore - 1
    );

    const reservedLoanId = reserveRes.created!.id;

    // Student cannot self-return book at desk or issue arbitrary books without library:manage
    await expect(
      issueLibraryLoanAction({
        bookTitle: 'Wings of Fire: An Autobiography',
        borrowerLabel: 'Rohan Gupta (DPGA/2022/1105)',
      })
    ).resolves.toMatchObject({ success: false });
    await expect(returnLibraryLoanAction(reservedLoanId)).resolves.toMatchObject({
      success: false,
    });

    // Student can renew active loan
    const renewed = await renewLibraryLoanAction(reservedLoanId, 7);
    expect(renewed.success).toBe(true);

    // Admin settles return and restores available copy
    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const returned = await returnLibraryLoanAction(reservedLoanId);
    expect(returned.success).toBe(true);
    expect(
      returned.state?.loans.find((l) => l.id === reservedLoanId)?.status
    ).toBe('returned');

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.getLibraryCirculationState(tenantId);
    expect(
      reloaded.loans.find((l) => l.id === reservedLoanId)?.status
    ).toBe('returned');
  });
});
