import { describe, it, expect } from 'vitest';
import { repository } from '@/lib/database/repository';

describe('Parent Homework Diary Sign-Off Persistence', () => {
  it('persists single homework acknowledgements and full daily diary sign-offs per ward', async () => {
    const tenantId = `tenant-hw-sign-${Date.now()}`;
    const emptyState = await repository.getHomeworkSignOffState(tenantId, 'enr-aarav');
    expect(emptyState.signedAt).toBeNull();
    expect(emptyState.acknowledgedIds).toHaveLength(0);

    const createdHw = await repository.createHomeworkAssignment(tenantId, {
      title: 'Trigonometry Ratios Worksheet',
      class_name: 'Class 10 - Section A',
      subject: 'Mathematics',
      subject_code: '041',
      teacher_name: 'Mrs. Sunita Deshmukh',
      due_date: '2026-12-15',
      max_marks: 20,
      description: 'Complete exercises 8.1 and 8.2.',
    });

    const single = await repository.acknowledgeParentHomework(tenantId, 'enr-aarav', 'hw-custom-01');
    expect(single.acknowledgedIds).toContain('hw-custom-01');

    const fullSignOff = await repository.acknowledgeParentHomework(tenantId, 'enr-aarav');
    expect(fullSignOff.signedAt).toContain('Today at');
    expect(fullSignOff.acknowledgedIds).toContain(createdHw.id);
    expect(fullSignOff.acknowledgedIds.length).toBeGreaterThanOrEqual(2);

    const otherTenantState = await repository.getHomeworkSignOffState(
      `other-${tenantId}`,
      'enr-aarav'
    );
    expect(otherTenantState.signedAt).toBeNull();
  });
});
