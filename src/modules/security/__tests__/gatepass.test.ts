import { describe, it, expect } from 'vitest';
import {
  createVisitorPass,
  issueStudentEarlyGatepass,
  confirmStudentExit,
} from '../gatepass';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';

describe('VidyaOS Campus Security & Gatepass Engine', () => {
  it('creates and validates a visitor entry pass', () => {
    const pass = createVisitorPass({
      visitorName: 'Rajesh Kulkarni',
      visitorPhone: '+91 98110 99887',
      visitorType: 'PARENT',
      purpose: 'Meeting Class Teacher regarding Olympiad preparation',
      hostName: 'Ms. Priya Sen',
      hostDepartment: 'Mathematics Department',
      vehicleNumber: 'DL-3C-AS-4012',
    });

    expect(pass.status).toBe('CHECKED_IN');
    expect(pass.badgeNumber).toMatch(/^VIS-/);
    expect(pass.vehicleNumber).toBe('DL-3C-AS-4012');
  });

  it('rejects visitor passes with invalid phone numbers or names', () => {
    expect(() =>
      createVisitorPass({
        visitorName: 'A',
        visitorPhone: '123',
        visitorType: 'GUEST',
        purpose: 'Hi',
        hostName: 'Teacher',
        hostDepartment: 'Admin',
      })
    ).toThrow();
  });

  it('issues student early gatepass and validates security perimeter exit', () => {
    const gatepass = issueStudentEarlyGatepass({
      studentId: 'std-101',
      studentName: 'Aarav Mehta',
      gradeSection: 'Grade 10-A',
      admissionNo: 'DPS-2024-0412',
      reason: 'DOCTOR_APPOINTMENT',
      detailedCause: 'Pre-scheduled dental orthodontic appointment',
      guardianName: 'Sanjay Mehta',
      guardianRelation: 'Father',
      guardianPhone: '+91 98110 12345',
      authorizedByTeacher: 'Ms. Priya Sen',
      authorizedByPrincipal: true,
    });

    expect(gatepass.status).toBe('ISSUED_PENDING_EXIT');
    expect(gatepass.authorizedByPrincipal).toBe(true);

    const exited = confirmStudentExit(gatepass);
    expect(exited.status).toBe('EXITED_CAMPUS');
    expect(exited.actualExitTime).toBeDefined();

    // Cannot exit again
    expect(() => confirmStudentExit(exited)).toThrow();
  });

  it('persists visitor check-ins and early student gatepasses in repository', async () => {
    const visitorRes = await repository.createVisitorPassRecord(MOCK_TENANT.id, {
      visitorName: 'Meenakshi Iyer',
      visitorPhone: '+91 98115 77889',
      visitorType: 'PARENT',
      purpose: 'Principal verification meeting',
      hostName: 'Dr. Anita Roy',
      hostDepartment: 'Principal Office',
    });
    expect(visitorRes.pass.status).toBe('CHECKED_IN');

    const checkedOut = await repository.checkoutVisitorRecord(
      MOCK_TENANT.id,
      visitorRes.pass.passId
    );
    expect(checkedOut.visitors.find((v) => v.passId === visitorRes.pass.passId)?.status).toBe(
      'CHECKED_OUT'
    );

    const gpRes = await repository.issueEarlyGatepassRecord(MOCK_TENANT.id, {
      studentId: 'enr-rohan',
      studentName: 'Rohan Mehra',
      gradeSection: 'Grade 10-A',
      admissionNo: 'DPGA/2021/1045',
      reason: 'FAMILY_EMERGENCY',
      detailedCause: 'Father picking up after medical message',
      guardianName: 'Rajesh Mehra',
      guardianRelation: 'Father',
      guardianPhone: '+91 98223 45678',
      authorizedByTeacher: 'Priya Nair',
    });
    expect(gpRes.gatepass.status).toBe('ISSUED_PENDING_EXIT');

    const exitedRes = await repository.confirmGatepassExitRecord(
      MOCK_TENANT.id,
      gpRes.gatepass.gatepassId
    );
    expect(
      exitedRes.gatepasses.find((g) => g.gatepassId === gpRes.gatepass.gatepassId)?.status
    ).toBe('EXITED_CAMPUS');
  });
});
