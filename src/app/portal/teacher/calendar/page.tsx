import { Metadata } from 'next';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { repository } from '@/lib/database/repository';
import { AcademicCalendarManager } from '@/components/modules/academics/academic-calendar-manager';

export const metadata: Metadata = {
  title: 'Faculty Academic Calendar & Term Dates | VidyaOS Teacher',
  description: 'View CBSE gazetted holidays, term exam cycles, PTMs, and teacher CPD training days.',
};

export default async function TeacherAcademicCalendarPage() {
  const auth = await getVerifiedAuthContext();
  const initialEvents = await repository.getAcademicCalendarEvents(auth.tenantId);

  return (
    <div className="max-w-7xl mx-auto">
      <AcademicCalendarManager viewMode="teacher" initialEvents={initialEvents} />
    </div>
  );
}
