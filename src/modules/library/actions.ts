'use server';

import { revalidatePath } from 'next/cache';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { assertAuthorized } from '@/lib/permissions/evaluator';

export async function issueLibraryBookAction(bookTitleOrId: string) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'library:manage');

  const updated = await repository.adjustLibraryBookCopies(auth.tenantId, bookTitleOrId, -1);
  revalidatePath('/portal/admin/library');
  revalidatePath('/portal/student/library');
  return { success: true, availableCopies: updated?.available_copies ?? null };
}

export async function returnLibraryBookAction(bookTitleOrId: string) {
  const auth = await getVerifiedAuthContext();
  await assertAuthorized(auth, 'library:manage');

  const updated = await repository.adjustLibraryBookCopies(auth.tenantId, bookTitleOrId, 1);
  revalidatePath('/portal/admin/library');
  revalidatePath('/portal/student/library');
  return { success: true, availableCopies: updated?.available_copies ?? null };
}
