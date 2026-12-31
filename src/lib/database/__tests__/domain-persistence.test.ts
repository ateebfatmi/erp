import { describe, it, expect, afterEach } from 'vitest';
import { repository } from '../repository';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '../domain-persistence';

describe('PostgreSQL Domain Persistence & Cold-Start Hydration', () => {
  afterEach(() => {
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('survives complete in-memory cache wipe across operational ERP modules', async () => {
    const dbRows = new Map<string, unknown>();
    const externalDbAdapter: DomainPersistenceAdapter = {
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    };

    setDomainPersistenceAdapter(externalDbAdapter);
    const tenantId = `tenant-persist-${Date.now()}`;

    await repository.saveSchoolSettings(tenantId, {
      schoolName: 'Cold Start Resilient Academy',
      affiliationNo: '9988776',
    });
    const nd = await repository.initiateNoDuesClearanceRecord(tenantId, {
      studentId: 'std-cold-1',
      studentName: 'Siddharth Joshi',
      admissionNo: 'CS-2026-01',
      gradeSection: 'Class 11-B',
      fatherName: 'Harish Joshi',
      withdrawalReason: 'Transfer',
    });
    const dispatchRes = await repository.sendManualDispatchRecord(tenantId, {
      channel: 'SMS',
      recipientPhone: '+91 98111 22334',
      recipientName: 'Harish Joshi',
      studentName: 'Siddharth Joshi',
      content: 'Test dispatch queue status',
    });
    expect(dispatchRes.created.status).toBe('QUEUED');

    await repository.submitCbtAttempt(tenantId, 'std-cold-1', {
      q1: 'CaCO3',
      q2: 'Between F and Center of Curvature (C)',
      q3: 'True',
      q4: 'Salivary Amylase',
      q5: 'True',
    });

    // Simulate serverless cold start by wiping all in-memory Maps
    repository.clearMemoryCacheForTests();

    const hydratedSettings = await repository.getSchoolSettings(tenantId);
    expect(hydratedSettings.schoolName).toBe('Cold Start Resilient Academy');
    expect(hydratedSettings.affiliationNo).toBe('9988776');

    const hydratedNoDues = await repository.getNoDuesClearances(tenantId);
    expect(hydratedNoDues.some((c) => c.clearanceId === nd.created.clearanceId)).toBe(true);

    const hydratedDispatch = await repository.getDispatchLogs(tenantId);
    expect(hydratedDispatch.some((d) => d.id === dispatchRes.created.id)).toBe(true);

    const hydratedCbt = await repository.getLatestCbtResult(tenantId, 'std-cold-1');
    expect(hydratedCbt?.netScore).toBe(20);
  });

  it('persists core portal arrays (notices, leads, leaves, homework, certificates, grievances, TCs) across cold starts', async () => {
    const dbRows = new Map<string, unknown>();
    const externalDbAdapter: DomainPersistenceAdapter = {
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    };

    setDomainPersistenceAdapter(externalDbAdapter);
    const tenantId = `tenant-core-arrays-${Date.now()}`;

    const hw = await repository.createHomeworkAssignment(tenantId, {
      title: 'Thermodynamics Lab Sheet',
      className: 'Class 11-A',
      subject: 'Physics',
      dueDate: '2026-12-31',
      maxMarks: 25,
      description: 'Submit numerical exercises',
    });

    const notice = await repository.publishNotice(tenantId, {
      title: 'Winter Break Circular',
      summary: 'Winter schedule announcement',
      content: 'Campus remains closed for winter break.',
      category: 'ACADEMIC',
      targetAudience: 'ALL_SCHOOL',
      signedBy: 'Principal Desk',
      isPinned: true,
      acknowledgementRequired: true,
    });
    await repository.acknowledgeNotice(tenantId, notice.id, 'parent-1');

    const certReq = await repository.submitCertificateRequest(tenantId, {
      enrollmentId: 'enr-1',
      studentName: 'Kabir Mehta',
      admissionNo: 'DPGA/2026/001',
      className: 'Class 9-A',
      type: 'Bonafide Student Certificate',
      purpose: 'Passport',
      urgency: 'Urgent (24 Hours)',
    });

    const leave = await repository.submitLeaveRequest(tenantId, {
      id: 'LV-COLD-1',
      studentId: 'enr-1',
      studentName: 'Kabir Mehta',
      gradeSection: 'Class 9-A',
      rollNo: '05',
      leaveType: 'MEDICAL',
      startDate: '2026-12-30',
      endDate: '2026-12-31',
      isHalfDay: false,
      totalDays: 2,
      reason: 'Dental procedure',
      parentContact: '+91 98111 00001',
      status: 'PENDING',
      appliedAt: '2026-12-29T10:00:00Z',
    });

    await repository.createAdmissionLead(tenantId, {
      id: 'lead-cold-1',
      studentName: 'Ira Verma',
      targetClass: 'Class 5',
      parentName: 'Mr. Vivek Verma',
      parentPhone: '+91 98000 11122',
      parentEmail: 'vivek@example.com',
      status: 'applied',
      applicationDate: '2026-12-28',
      entranceScore: 89,
      admissionFee: 45000,
    });

    await repository.createGrievanceTicket(tenantId, {
      id: 'TKT-COLD-1',
      ticketNo: 'TKT-990',
      category: 'TRANSPORT_ROUTE',
      subject: 'Morning pickup delay',
      description: 'Bus arrived 20 mins late on Route 4.',
      status: 'OPEN',
      priority: 'HIGH',
      slaDeadline: '2026-12-30 10:00',
      studentId: 'enr-1',
      studentName: 'Kabir Mehta',
      parentName: 'Mr. Mehta',
      parentPhone: '+91 98111 00002',
      assignedOfficer: 'Transport Officer',
      createdAt: '2026-12-29T08:00:00Z',
      messages: [],
    });

    repository.clearMemoryCacheForTests();

    const hydratedHw = await repository.getHomeworkAssignments(tenantId);
    expect(hydratedHw.some((x) => x.id === hw.id)).toBe(true);

    const hydratedNotices = await repository.getNotices(tenantId, 'parent-1');
    expect(hydratedNotices.notices.some((x) => x.id === notice.id)).toBe(true);
    expect(hydratedNotices.acknowledgedIds).toContain(notice.id);

    const hydratedCertReqs = await repository.getCertificateRequests(tenantId);
    expect(hydratedCertReqs.some((x) => x.id === certReq.id)).toBe(true);

    const hydratedLeaves = await repository.getLeaveRequests(tenantId);
    expect(hydratedLeaves.some((x) => x.id === leave.id)).toBe(true);

    const hydratedLeads = await repository.getAdmissionLeads(tenantId);
    expect(hydratedLeads.some((x) => x.id === 'lead-cold-1')).toBe(true);

    const hydratedTickets = await repository.getGrievanceTickets(tenantId);
    expect(hydratedTickets.some((x) => x.id === 'TKT-COLD-1')).toBe(true);
  });
});
