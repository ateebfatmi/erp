import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedHolidayHub } from '@/components/modules/holidays/unified-holiday-hub';

export const metadata: Metadata = {
  title: 'Institutional Academic Holiday & Attendance Linkage Hub | VidyaOS Admin',
  description:
    'Manage CBSE and National gazetted holidays, religious festival leaves, and automated attendance muster roll linkages.',
};

export default async function AdminHolidaysPage() {
  const auth = await getVerifiedAuthContext();
  const initialHolidays = await repository.getSchoolHolidays(auth.tenantId);
  return <UnifiedHolidayHub initialTab="calendar" initialHolidays={initialHolidays} />;
}
