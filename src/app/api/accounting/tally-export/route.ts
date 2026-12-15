import { NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { calculateSalaryBreakdown } from '@/modules/payroll/calculator';
import {
  buildFeeTransactionVouchers,
  buildPayrollJournalVoucher,
  exportToTallyXml,
} from '@/modules/accounting/double-entry';

export async function GET() {
  const authRes = await authorizeApiRequest('reports:financial');
  if (authRes.errorResponse) return authRes.errorResponse;
  const { auth } = authRes;

  const tenant = (await repository.getTenantBySlug(auth.tenantId)) || MOCK_TENANT;
  const transactions = await repository.getFeeTransactions(auth.tenantId);
  const employees = await repository.getEmployees(auth.tenantId);

  const feeVouchers = buildFeeTransactionVouchers(transactions);

  const payrollTotals = employees.reduce(
    (acc, emp) => {
      const b = calculateSalaryBreakdown(emp.basic_salary);
      return {
        gross: acc.gross + b.grossSalary,
        net: acc.net + b.netSalary,
        statutory: acc.statutory + b.epf + b.esi + b.professionalTax,
        tds: acc.tds + b.tds,
      };
    },
    { gross: 0, net: 0, statutory: 0, tds: 0 }
  );

  const payrollVoucher = buildPayrollJournalVoucher(payrollTotals, employees.length);
  const xml = exportToTallyXml(tenant.name, [...feeVouchers, payrollVoucher]);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Content-Disposition': 'attachment; filename="tally_school_vouchers.xml"',
    },
  });
}
