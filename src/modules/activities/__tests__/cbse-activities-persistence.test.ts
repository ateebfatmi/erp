import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  createEbsbActivityAction,
  createSahodayaEventAction,
  logEbsbBhashaPracticeAction,
} from '../actions';
import { createHubBookingAction } from '@/modules/academics/hubs-actions';
import { bookAlumniMentorshipAction } from '@/modules/students/actions';
import { INITIAL_ALUMNI_ROSTER } from '@/modules/students/alumni';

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

describe('CBSE Activities (EBSB, Sahodaya, Hubs of Learning) & Alumni Mentorship Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists EBSB activities and student Bhasha practice across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const studentTry = await createEbsbActivityAction({
      title: 'Unauthorized Event',
      pillar: 'bhasha_sangam',
      scheduledDate: '2026-12-20',
      participantCount: 40,
      pairedStateFocus: 'Sikkim',
      description: 'Should fail for student role',
    });
    expect(studentTry.success).toBe(false);

    const bhashaRes = await logEbsbBhashaPracticeAction('bs-1', 10);
    expect(bhashaRes.success).toBe(true);

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const adminCreate = await createEbsbActivityAction({
      title: 'Sikkim Thangka Painting Workshop',
      pillar: 'folk_dance_music',
      scheduledDate: '2026-12-22',
      participantCount: 65,
      pairedStateFocus: 'Sikkim',
      description: 'Art-integrated cultural exchange.',
    });
    expect(adminCreate.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getEbsbState(tenantId);
    expect(hydrated.activities.some((a) => a.title === 'Sikkim Thangka Painting Workshop')).toBe(
      true
    );
  });

  it('persists Sahodaya events, Hubs of Learning cluster bookings, and Alumni mentorship bookings', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const sahRes = await createSahodayaEventAction({
      title: 'Inter-School Robotics Challenge 2026',
      clusterName: 'Delhi Central Sahodaya School Complex',
      hostSchool: 'Modern Public School',
      venueAddress: 'Shalimar Bagh Auditorium',
      eventDate: '2026-12-28',
      reportingTime: '08:30 AM',
      category: 'science_robotics',
      ageGroup: 'under_17',
      transportMode: 'school_bus',
      vehicleNumber: 'DL-1P-9090',
    });
    expect(sahRes.success).toBe(true);

    const hubRes = await createHubBookingAction({
      facilityName: 'Robotics Prototyping Studio',
      requestingSchoolName: 'DAV Model School',
      bookingDate: '2026-12-29',
      timeSlot: '09:00 AM - 12:00 PM',
      delegationSize: 28,
      purpose: 'Arduino obstacle robotics sprint',
    });
    expect(hubRes.success).toBe(true);

    setTestAuthContextOverride({ userId: 'student-1', tenantId, roleKey: 'student' });
    const mentor = INITIAL_ALUMNI_ROSTER[0];
    const alumRes = await bookAlumniMentorshipAction({
      mentorId: mentor.id,
      studentAdmissionNo: 'DPGA/2021/1042',
      studentName: 'Aarav Mehta',
      studentGrade: 'Class 10-A',
      statementOfPurpose: 'Preparing for JEE Advanced Physics and want structured revision advice.',
      preferredSlot: mentor.availableSlots?.[0] || 'Saturday 5:00 PM IST',
    });
    expect(alumRes.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const [events, hub, sessions] = await Promise.all([
      repository.getSahodayaEvents(tenantId),
      repository.getHubsOfLearningState(tenantId),
      repository.getAlumniMentorshipSessions(tenantId),
    ]);
    expect(events.some((e) => e.title === 'Inter-School Robotics Challenge 2026')).toBe(true);
    expect(hub.bookings.some((b) => b.facilityName === 'Robotics Prototyping Studio')).toBe(true);
    expect(
      sessions.some((s) => s.statementOfPurpose.includes('JEE Advanced Physics'))
    ).toBe(true);
  });
});
