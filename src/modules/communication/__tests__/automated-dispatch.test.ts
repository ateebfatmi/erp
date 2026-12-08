import { describe, it, expect } from 'vitest';
import { repository } from '@/lib/database/repository';

describe('Automated SMS/WhatsApp Dispatch Gateway Persistence', () => {
  it('persists automated DLT batch triggers and manual dispatches per tenant', async () => {
    const tenantId = `tenant-dispatch-${Date.now()}`;
    const initial = await repository.getDispatchLogs(tenantId);
    expect(initial.length).toBeGreaterThan(0);

    const batchRes = await repository.triggerAutomatedDispatchBatch(
      tenantId,
      'RFID_GATE_ABSENTEE',
      [
        {
          name: 'Dr. Vivek Sengupta',
          phone: '+91 98334 45566',
          studentName: 'Kabir Sengupta',
          customData: { class_name: 'Class 10-A' },
        },
      ]
    );
    expect(batchRes.created).toHaveLength(1);
    expect(batchRes.logs.length).toBe(initial.length + 1);

    const manualRes = await repository.sendManualDispatchRecord(tenantId, {
      channel: 'WHATSAPP',
      recipientPhone: '+91 98110 12345',
      recipientName: 'Rajesh Sharma',
      studentName: 'Aarav Sharma',
      content: 'School reopens at normal timings tomorrow.',
    });
    expect(manualRes.created.channel).toBe('WHATSAPP');
    expect(manualRes.logs[0].id).toBe(manualRes.created.id);

    const otherTenant = await repository.getDispatchLogs(`other-${tenantId}`);
    expect(otherTenant.some((d) => d.id === manualRes.created.id)).toBe(false);
  });
});
