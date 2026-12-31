import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { AcademicCalendarManager } from '@/components/modules/academics/academic-calendar-manager';

export const metadata: Metadata = {
  title: 'Institutional Academic Calendar | VidyaOS Admin',
  description: 'Manage annual gazetted holidays, term exam windows, and CBSE Rule 14.1 220-day working compliance.',
};

export default async function AdminAcademicCalendarPage() {
  const auth = await getVerifiedAuthContext();
  const initialEvents = await repository.getAcademicCalendarEvents(auth.tenantId);

  return (
    <div className="max-w-7xl mx-auto">
      <AcademicCalendarManager viewMode="admin" initialEvents={initialEvents} />
    </div>
  );
}
