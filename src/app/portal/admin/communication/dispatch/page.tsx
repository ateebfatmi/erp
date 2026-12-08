import React from 'react';
import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { UnifiedDispatchHub } from '@/components/modules/communication/unified-dispatch-hub';

export const metadata: Metadata = {
  title: 'Automated SMS & WhatsApp Communication Gateway | VidyaOS Admin',
  description: 'Enterprise carrier gateway: morning RFID absentee alerts, term fee due WhatsApp reminders, TRAI DLT template registry, and broadcast simulator.',
};

export default async function AdminDispatchPage() {
  const auth = await getVerifiedAuthContext();
  const initialLogs = await repository.getDispatchLogs(auth.tenantId);
  return <UnifiedDispatchHub initialLogs={initialLogs} />;
}
