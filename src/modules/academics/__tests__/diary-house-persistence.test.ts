import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import { addTeacherDiaryEntryAction, verifyTeacherDiaryWeekAction } from '../actions';
import { concludeHouseEventAction } from '@/modules/activities/actions';
import { INITIAL_HOUSE_EVENTS } from '@/modules/activities/house-system';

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

describe('Teacher Weekly Diary & Inter-House Championship Persistence', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('persists Teacher Diary logs and Principal verification across cold starts', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'teacher-1', tenantId, roleKey: 'teacher' });
    const added = await addTeacherDiaryEntryAction({
      teacherName: 'Mrs. Sunita Deshmukh',
      weekNumber: 33,
      date: '2026-12-28',
      periodNo: 3,
      classGrade: 10,
      section: 'A',
      subject: 'Mathematics',
      topicTaught: 'Arithmetic Progressions n-th term proofs',
      homeworkAssigned: 'NCERT Ex 5.2 Q1-10',
    });
    expect(added.success).toBe(true);

    const teacherVerifyTry = await verifyTeacherDiaryWeekAction(33, 'Attempt');
    expect(teacherVerifyTry.success).toBe(false);

    setTestAuthContextOverride({ userId: 'principal-1', tenantId, roleKey: 'principal' });
    const principalVerify = await verifyTeacherDiaryWeekAction(33, 'Verified & Approved.');
    expect(principalVerify.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const entries = await repository.getTeacherDiaryEntries(tenantId);
    const saved = entries.find((e) => e.topicTaught.includes('Arithmetic Progressions'));
    expect(saved?.supervisorStatus).toBe('PRINCIPAL_VERIFIED');
  });

  it('rejects duplicate podium houses and persists House Championship standings', async () => {
    attachMemoryAdapter();
    const tenantId = 'tenant-dpga-delhi';

    setTestAuthContextOverride({ userId: 'admin-1', tenantId, roleKey: 'school_admin' });
    const scheduledEvent = INITIAL_HOUSE_EVENTS.find((e) => e.status === 'SCHEDULED') || INITIAL_HOUSE_EVENTS[0];

    const duplicate = await concludeHouseEventAction({
      eventId: scheduledEvent.id,
      firstHouse: 'ASHOKA',
      secondHouse: 'ASHOKA',
      thirdHouse: 'SHIVAJI',
      honorees: ['Aarav Mehta'],
    });
    expect(duplicate.success).toBe(false);

    const valid = await concludeHouseEventAction({
      eventId: scheduledEvent.id,
      firstHouse: 'ASHOKA',
      secondHouse: 'TAGORE',
      thirdHouse: 'SHIVAJI',
      honorees: ['Aarav Mehta', 'Diya Kapoor'],
    });
    expect(valid.success).toBe(true);

    repository.clearMemoryCacheForTests();
    const hydrated = await repository.getHouseChampionshipState(tenantId);
    const concluded = hydrated.events.find((e) => e.id === scheduledEvent.id);
    expect(concluded?.status).toBe('CONCLUDED');
    expect(concluded?.firstPlaceHouse).toBe('ASHOKA');
  });
});
