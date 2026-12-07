import React from 'react';
import Link from 'next/link';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CheckCircle2, CreditCard, FileSpreadsheet, FileText, Receipt, Search, X } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { recordFeePaymentAction } from '@/modules/fees/actions';
import { UnifiedFeesHub } from '@/components/modules/fees/unified-fees-hub';
import { TriplicateReceiptTriggerButton } from '@/components/modules/fees/triplicate-fee-receipt-modal';
import { calculateSalaryBreakdown } from '@/modules/payroll/calculator';
import {
  buildFeeTransactionVouchers,
  buildPayrollJournalVoucher,
} from '@/modules/accounting/double-entry';

export default async function FeesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; feeStatus?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolvedSearch = await searchParams;
  const searchQuery = (resolvedSearch.search || '').trim();
  const statusFilter = resolvedSearch.feeStatus || 'all';

  const feeAllocations = await repository.getFeeAllocations(auth.tenantId);
  const transactions = await repository.getFeeTransactions(auth.tenantId);
  const enrollments = await repository.getEnrollments(auth.tenantId);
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
  const ledgerVouchers = [
    ...feeVouchers,
    buildPayrollJournalVoucher(payrollTotals, employees.length),
  ];

  const filteredAllocations = feeAllocations.filter((alloc) => {
    if (statusFilter !== 'all' && alloc.status !== statusFilter) return false;
    if (!searchQuery) return true;
    const enrollment = enrollments.find((e) => e.id === alloc.enrollment_id);
    const q = searchQuery.toLowerCase();
    return (
      (enrollment?.student?.full_name || '').toLowerCase().includes(q) ||
      (enrollment?.student?.admission_number || '').toLowerCase().includes(q) ||
      (alloc.title || alloc.structure_id || '').toLowerCase().includes(q)
    );
  });

  const totalCollected = transactions.reduce((acc, t) => acc + t.total_amount, 0);
  const totalDue = feeAllocations.reduce(
    (acc, a) => acc + (a.due_amount - a.discount_amount - a.paid_amount),
    0
  );

  async function handleCashierPayment(formData: FormData) {
    'use server';
    const allocationId = String(formData.get('allocationId'));
    const amount = Number(formData.get('amount') || 0);
    const paymentMethod = String(formData.get('paymentMethod')) as
      | 'razorpay'
      | 'upi'
      | 'cash'
      | 'cheque'
      | 'bank_transfer'
      | 'dd';
    const referenceNumber = String(formData.get('referenceNumber') || '');

    const currentAlloc = feeAllocations.find((a) => a.id === allocationId);
    if (!currentAlloc) return;

    await recordFeePaymentAction({
      enrollmentId: currentAlloc.enrollment_id,
      allocationIds: [currentAlloc.id],
      amount,
      paymentMethod,
      referenceNumber,
    });
  }

  const collectionsContent = (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Total Fee Collected (YTD)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {formatCurrency(totalCollected)}
            </div>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">
              100% Reconciled
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Total Outstanding Dues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">
              {formatCurrency(totalDue)}
            </div>
            <p className="text-[11px] text-amber-600 font-medium mt-1">
              {feeAllocations.filter((a) => a.status === 'unpaid').length} Pending Allocations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Active Payment Gateway
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Razorpay Commercial</span>
              <Badge variant="success">Active</Badge>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              UPI, NetBanking, Debit/Credit Cards Enabled
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Pending Allocations & Offline Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Table of Student Allocations */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-bold text-slate-800">
                    Student Fee Allocation & Demand Register
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    Real-time status of academic year fee installments and concessions.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <a href="/api/reports/export?report=fee-collection&format=xlsx" download>
                    <Button variant="outline" size="sm" className="h-7 px-2.5 text-[11px] gap-1">
                      <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Excel
                    </Button>
                  </a>
                  <a href="/api/reports/export?report=fee-collection&format=pdf" target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm" className="h-7 px-2.5 text-[11px] gap-1">
                      <FileText className="h-3.5 w-3.5 text-rose-600" /> PDF
                    </Button>
                  </a>
                  <Badge variant="outline">
                    {filteredAllocations.length} / {feeAllocations.length} Records
                  </Badge>
                </div>
              </div>

              <form method="GET" action="/portal/admin/fees" className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    name="search"
                    defaultValue={searchQuery}
                    placeholder="Filter by student, Adm No, or fee head..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>
                <select
                  name="feeStatus"
                  defaultValue={statusFilter}
                  className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="unpaid">Outstanding</option>
                  <option value="partially_paid">Partially Paid</option>
                  <option value="paid">Fully Settled</option>
                </select>
                <Button type="submit" size="sm" variant="outline" className="h-8 text-xs cursor-pointer">
                  Apply
                </Button>
                {(searchQuery || statusFilter !== 'all') && (
                  <Link
                    href="/portal/admin/fees"
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 px-2 py-1"
                  >
                    <X className="h-3.5 w-3.5" /> Clear
                  </Link>
                )}
              </form>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Student / Allocation</th>
                      <th className="px-4 py-2.5 font-medium">Fee Title</th>
                      <th className="px-4 py-2.5 font-medium">Due Amount</th>
                      <th className="px-4 py-2.5 font-medium">Due Date</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAllocations.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                          No fee allocations match your current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredAllocations.map((alloc) => {
                      const enrollment = enrollments.find((e) => e.id === alloc.enrollment_id);
                      const balance = alloc.due_amount - alloc.discount_amount - alloc.paid_amount;
                      return (
                        <tr key={alloc.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800">
                              {enrollment?.student?.full_name || alloc.enrollment_id}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Adm: {enrollment?.student?.admission_number || 'N/A'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {alloc.title || alloc.structure_id}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-slate-900">
                              {formatCurrency(balance)}
                            </span>
                            {alloc.discount_amount > 0 && (
                              <span className="text-[10px] text-emerald-600 block">
                                (Saved {formatCurrency(alloc.discount_amount)})
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {formatDate(alloc.due_date)}
                          </td>
                          <td className="px-4 py-3">
                            {alloc.status === 'paid' && (
                              <Badge variant="success">Fully Settled</Badge>
                            )}
                            {alloc.status === 'partially_paid' && (
                              <Badge variant="warning">Partially Paid</Badge>
                            )}
                            {alloc.status === 'unpaid' && (
                              <Badge variant="destructive">Outstanding</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    }))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Recent Fee Transactions */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Receipt className="h-4 w-4 text-emerald-600" />
                Audited Collection Receipts
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Receipt No</th>
                      <th className="px-4 py-2.5 font-medium">Date</th>
                      <th className="px-4 py-2.5 font-medium">Payment Mode</th>
                      <th className="px-4 py-2.5 font-medium">Reference ID</th>
                      <th className="px-4 py-2.5 font-medium">Amount</th>
                      <th className="px-4 py-2.5 font-medium text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((tx) => {
                      const txEnrollment = enrollments.find((e) => e.id === tx.enrollment_id);
                      return (
                      <tr key={tx.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                          {tx.receipt_number}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {formatDate(tx.recorded_at)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="capitalize px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                            {tx.payment_method.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                          {tx.reference_number || tx.receipt_number}
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-600">
                          {formatCurrency(tx.total_amount)}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2.5 whitespace-nowrap">
                          <TriplicateReceiptTriggerButton
                            tx={tx}
                            studentName={txEnrollment?.student?.full_name || tx.student_name}
                            admissionNumber={txEnrollment?.student?.admission_number || tx.admission_number}
                            className={txEnrollment?.class_name || 'Class 10'}
                            sectionName={txEnrollment?.section_name || 'A'}
                            compact
                          />
                          <a
                            href={`/api/documents/fee-receipt/${tx.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-600 hover:underline font-medium text-[11px]"
                          >
                            PDF Receipt
                          </a>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Offline Cashier Desk Form */}
        <div className="space-y-4">
          <Card className="border-blue-100 bg-blue-50/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-blue-600" />
                Offline Collection & Cashier Entry
              </CardTitle>
              <p className="text-xs text-slate-500">
                Record in-person cash, cheque, or POS card collections at the campus counter.
              </p>
            </CardHeader>
            <CardContent>
              <form action={handleCashierPayment} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Select Fee Allocation
                  </label>
                  <select
                    name="allocationId"
                    required
                    className="w-full text-xs rounded-md border border-slate-300 p-2 bg-white"
                  >
                    <option value="">-- Choose Pending Account --</option>
                    {feeAllocations
                      .filter((a) => a.status !== 'paid')
                      .map((a) => {
                        const enrollment = enrollments.find((e) => e.id === a.enrollment_id);
                        return (
                          <option key={a.id} value={a.id}>
                            {enrollment?.student?.full_name || a.title || 'Student'} — Bal:{' '}
                            {formatCurrency(a.due_amount - a.discount_amount - a.paid_amount)}
                          </option>
                        );
                      })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Amount Received (₹)
                  </label>
                  <Input
                    name="amount"
                    type="number"
                    step="1"
                    min="1"
                    placeholder="Enter collected amount"
                    required
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Instrument / Channel
                  </label>
                  <select
                    name="paymentMethod"
                    required
                    className="w-full text-xs rounded-md border border-slate-300 p-2 bg-white"
                  >
                    <option value="upi">UPI / QR Code</option>
                    <option value="razorpay">Razorpay Checkout</option>
                    <option value="cash">Cash Counter</option>
                    <option value="cheque">Cheque / Demand Draft</option>
                    <option value="bank_transfer">Direct Bank Transfer / NEFT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Reference / Transaction ID
                  </label>
                  <Input
                    name="referenceNumber"
                    placeholder="e.g. UTR / Cheque No / UPI Ref"
                    className="text-xs font-mono"
                  />
                </div>

                <div className="pt-2">
                  <Button type="submit" size="sm" className="w-full gap-1.5 bg-blue-600">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Issue Receipt & Settle Ledger</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  return (
    <UnifiedFeesHub
      initialTab="collections"
      collectionsContent={collectionsContent}
      initialVouchers={ledgerVouchers}
    />
  );
}
