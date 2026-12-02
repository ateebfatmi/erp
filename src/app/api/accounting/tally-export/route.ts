import { NextResponse } from 'next/server';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { calculateSalaryBreakdown } from '@/modules/payroll/calculator';
import {
  createJournalVoucher,
  exportToTallyXml,
  JournalVoucher,
} from '@/modules/accounting/double-entry';

export async function GET() {
  const transactions = await repository.getFeeTransactions(MOCK_TENANT.id);
  const employees = await repository.getEmployees(MOCK_TENANT.id);

  const feeVouchers: JournalVoucher[] = transactions.map((tx) => {
    const tuition = Math.round(tx.total_amount * 0.75);
    const lab = tx.total_amount - tuition;
    const dateKey = (tx.recorded_at || '2026-11-24').slice(0, 10).replace(/-/g, '');
    return createJournalVoucher(
      tx.receipt_number,
      dateKey,
      'receipt',
      `Fee collected from ${tx.student_name || tx.enrollment_id} (${tx.admission_number || 'Student'}) via ${tx.payment_method.toUpperCase()}`,
      [
        { accountCode: '1001', debit: tx.total_amount, credit: 0 },
        { accountCode: '3001', debit: 0, credit: tuition },
        { accountCode: '3002', debit: 0, credit: lab },
      ]
    );
  });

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

  const payrollVoucher = createJournalVoucher(
    'PYMT/2026/PAYROLL',
    '20261130',
    'payment',
    `Monthly Faculty & Staff payroll disbursement (${employees.length} employees)`,
    [
      { accountCode: '4001', debit: payrollTotals.gross, credit: 0 },
      { accountCode: '1001', debit: 0, credit: payrollTotals.net },
      { accountCode: '2002', debit: 0, credit: payrollTotals.statutory },
      { accountCode: '2003', debit: 0, credit: payrollTotals.tds },
    ]
  );

  const vouchers = [...feeVouchers, payrollVoucher];
  const xml = exportToTallyXml(MOCK_TENANT.name, vouchers);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Content-Disposition': 'attachment; filename="tally_school_vouchers.xml"',
    },
  });
}
