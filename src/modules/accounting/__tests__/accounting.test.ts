import { describe, it, expect } from 'vitest';
import {
  createJournalVoucher,
  calculateTrialBalance,
  exportToTallyXml,
  buildFeeTransactionVouchers,
  buildPayrollJournalVoucher,
  serializeTrialBalanceCsv,
} from '../double-entry';

describe('Double-Entry School Accounting & Daybook Engine', () => {
  it('strictly validates mathematical balance (Total Debits === Total Credits)', () => {
    // Valid balanced receipt voucher
    const v1 = createJournalVoucher(
      'VCH-001',
      '2026-11-24',
      'receipt',
      'Fee Collection',
      [
        { accountCode: '1001', debit: 19500, credit: 0 },
        { accountCode: '3001', debit: 0, credit: 15000 },
        { accountCode: '3002', debit: 0, credit: 4500 },
      ]
    );

    expect(v1.totalDebit).toBe(19500);
    expect(v1.totalCredit).toBe(19500);
    expect(v1.isBalanced).toBe(true);

    // Unbalanced voucher should be flagged
    const vBad = createJournalVoucher(
      'VCH-ERR',
      '2026-11-24',
      'payment',
      'Erroneous Entry',
      [
        { accountCode: '1001', debit: 1000, credit: 0 },
        { accountCode: '4001', debit: 0, credit: 800 },
      ]
    );

    expect(vBad.totalDebit).toBe(1000);
    expect(vBad.totalCredit).toBe(800);
    expect(vBad.isBalanced).toBe(false);
  });

  it('computes Trial Balance and verifies zero net variance across ledger', () => {
    const v1 = createJournalVoucher('V1', '2026-11-24', 'receipt', 'Fee', [
      { accountCode: '1001', debit: 20000, credit: 0 },
      { accountCode: '3001', debit: 0, credit: 20000 },
    ]);

    const v2 = createJournalVoucher('V2', '2026-11-24', 'payment', 'Salary', [
      { accountCode: '4001', debit: 15000, credit: 0 },
      { accountCode: '1001', debit: 0, credit: 15000 },
    ]);

    const tb = calculateTrialBalance([v1, v2]);

    expect(tb.totalDebit).toBe(35000);
    expect(tb.totalCredit).toBe(35000);
    expect(tb.isBalanced).toBe(true);
  });

  it('exports vouchers into valid Tally Prime XML structure', () => {
    const v = createJournalVoucher('V1', '20261124', 'receipt', 'Fee', [
      { accountCode: '1001', debit: 10000, credit: 0 },
      { accountCode: '3001', debit: 0, credit: 10000 },
    ]);

    const xml = exportToTallyXml('Delhi Public Global Academy', [v]);

    expect(xml).toContain('<ENVELOPE>');
    expect(xml).toContain('<TALLYREQUEST>Import Data</TALLYREQUEST>');
    expect(xml).toContain('<SVCURRENTCOMPANY>Delhi Public Global Academy</SVCURRENTCOMPANY>');
    expect(xml).toContain('<VOUCHER VCHTYPE="RECEIPT"');
    expect(xml).toContain('<VOUCHERNUMBER>V1</VOUCHERNUMBER>');
    expect(xml).toContain('</ENVELOPE>');
  });

  it('derives balanced vouchers from fee transactions and payroll and serializes Trial Balance CSV', () => {
    const feeVouchers = buildFeeTransactionVouchers([
      {
        receipt_number: 'RCPT-101',
        recorded_at: '2026-11-24T10:00:00Z',
        total_amount: 10000,
        student_name: 'Aarav & Riya',
        enrollment_id: 'enr-1',
        admission_number: 'ADM-01',
        payment_method: 'upi',
      },
    ]);
    expect(feeVouchers).toHaveLength(1);
    expect(feeVouchers[0].isBalanced).toBe(true);
    expect(feeVouchers[0].totalDebit).toBe(10000);

    const payrollVoucher = buildPayrollJournalVoucher(
      { gross: 100000, net: 82000, statutory: 10000, tds: 8000 },
      2
    );
    expect(payrollVoucher.isBalanced).toBe(true);
    expect(payrollVoucher.totalCredit).toBe(100000);

    const xml = exportToTallyXml('DPGA & Co', [...feeVouchers, payrollVoucher]);
    expect(xml).toContain('DPGA &amp; Co');
    expect(xml).toContain('Aarav &amp; Riya');

    const tb = calculateTrialBalance([...feeVouchers, payrollVoucher]);
    expect(tb.isBalanced).toBe(true);
    const csv = serializeTrialBalanceCsv(tb.items);
    expect(csv).toContain('Account Code,Account Name,Category');
    expect(csv).toContain('1001,"HDFC Bank Operations A/C",ASSET');
  });
});
