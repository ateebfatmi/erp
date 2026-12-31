import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { AcademicCalendarManager } from '@/components/modules/academics/academic-calendar-manager';

export const metadata: Metadata = {
  title: 'My Academic Calendar & Events | VidyaOS Student',
  description: 'View exam dates, sports day, vacation breaks, and gazetted national holidays.',
};

export default async function StudentAcademicCalendarPage() {
  const auth = await getVerifiedAuthContext();
  const initialEvents = await repository.getAcademicCalendarEvents(auth.tenantId);

  return (
    <div className="max-w-7xl mx-auto">
      <AcademicCalendarManager viewMode="student" initialEvents={initialEvents} />
    </div>
  );
}
