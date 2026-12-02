import { describe, it, expect } from 'vitest';
import { repository } from '@/lib/database/repository';
import { calculateSalaryBreakdown } from '@/modules/payroll/calculator';
import { MOCK_TENANT } from '@/lib/database/mock-data';

describe('Staff Repository Onboarding & Payroll Integration', () => {
  it('persists a newly onboarded employee and computes accurate statutory breakdown', async () => {
    const before = await repository.getEmployees(MOCK_TENANT.id);
    const created = await repository.createEmployee(MOCK_TENANT.id, {
      employeeCode: 'DPGA-TEST-901',
      fullName: 'Ms. Ananya Sen',
      department: 'Science',
      designation: 'PGT Chemistry',
      email: 'ananya.sen@dpga.edu.in',
      phone: '+91 98111 22233',
      joiningDate: '2026-12-01',
      basicSalary: 52000,
    });

    expect(created.tenant_id).toBe(MOCK_TENANT.id);
    expect(created.employee_code).toBe('DPGA-TEST-901');
    expect(created.department_name).toBe('Science');
    expect(created.designation_name).toBe('PGT Chemistry');
    expect(created.basic_salary).toBe(52000);
    expect(created.status).toBe('active');

    const after = await repository.getEmployees(MOCK_TENANT.id);
    expect(after.length).toBe(before.length + 1);
    expect(after.some((e) => e.id === created.id)).toBe(true);

    const breakdown = calculateSalaryBreakdown(created.basic_salary);
    expect(breakdown.grossSalary).toBeGreaterThan(created.basic_salary);
    expect(breakdown.netSalary).toBe(breakdown.grossSalary - breakdown.totalDeductions);
  });
});
