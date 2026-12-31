'use server';

import { revalidatePath } from 'next/cache';
import { repository, type PortalLibraryState } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';
import type { BookLoan } from './circulation';

function safeRevalidateLibraryPaths() {
  try {
    revalidatePath('/portal/admin/library');
    revalidatePath('/portal/student/library');
  } catch {
    // Safe no-op in tests
  }
}

export async function issueLibraryBookAction(bookTitleOrId: string) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'library:manage');

  const updated = await repository.adjustLibraryBookCopies(auth.tenantId, bookTitleOrId, -1);
  safeRevalidateLibraryPaths();
  return { success: true, availableCopies: updated?.available_copies ?? null };
}

export async function returnLibraryBookAction(bookTitleOrId: string) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'library:manage');

  const updated = await repository.adjustLibraryBookCopies(auth.tenantId, bookTitleOrId, 1);
  safeRevalidateLibraryPaths();
  return { success: true, availableCopies: updated?.available_copies ?? null };
}

export async function issueLibraryLoanAction(payload: {
  bookTitle: string;
  borrowerLabel: string;
}): Promise<{
  success: boolean;
  created?: BookLoan;
  state?: PortalLibraryState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'library:manage');
    const res = await repository.issueLibraryLoan(auth.tenantId, payload);
    safeRevalidateLibraryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to issue library volume.',
    };
  }
}

export async function returnLibraryLoanAction(loanId: string): Promise<{
  success: boolean;
  fineCollected?: number;
  state?: PortalLibraryState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'library:manage');
    const res = await repository.returnLibraryLoan(auth.tenantId, loanId);
    safeRevalidateLibraryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to return library book.',
    };
  }
}

export async function renewLibraryLoanAction(
  loanId: string,
  extraDays: 7 | 14 = 14
): Promise<{
  success: boolean;
  nextDueDate?: string;
  state?: PortalLibraryState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const res = await repository.renewLibraryLoan(auth.tenantId, loanId, extraDays);
    safeRevalidateLibraryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to renew loan.',
    };
  }
}

export async function reserveStudentLibraryBookAction(payload: {
  bookId: string;
  borrowerName: string;
  borrowerCode: string;
}): Promise<{
  success: boolean;
  created?: BookLoan;
  state?: PortalLibraryState;
  error?: string;
}> {
  try {
    const auth = await getVerifiedAuthContext();
    await assertAuthorized(auth, 'students:view');
    const res = await repository.reserveStudentLibraryBook(auth.tenantId, payload);
    safeRevalidateLibraryPaths();
    return { success: true, ...res };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to reserve library book.',
    };
  }
}
