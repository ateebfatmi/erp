'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useEscapeKey } from '@/lib/hooks/use-escape-key';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FileSpreadsheet,
  Download,
  CheckCircle2,
  Scale,
  BookOpen,
  Plus,
  Search,
  Trash2,
  AlertCircle,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';
import {
  CHART_OF_ACCOUNTS,
  createJournalVoucher,
  calculateTrialBalance,
  serializeTrialBalanceCsv,
  JournalVoucher,
} from '@/modules/accounting/double-entry';

const SAMPLE_VOUCHERS: JournalVoucher[] = [
  createJournalVoucher(
    'RCPT/2026/10492',
    '2026-11-24',
    'receipt',
    'Quarter 4 Tuition & Lab fee collected from Aarav Mehta (Class 10A) via Razorpay UPI',
    [
      { accountCode: '1001', debit: 19500, credit: 0, narration: 'HDFC Ops A/C - UPI Credit' },
      { accountCode: '3001', debit: 0, credit: 15000, narration: 'Q4 Tuition Fee' },
      { accountCode: '3002', debit: 0, credit: 4500, narration: 'Smart ICT / Lab Charges' },
    ]
  ),
  createJournalVoucher(
    'PYMT/2026/0891',
    '2026-11-24',
    'payment',
    'November 2026 Faculty payroll disbursed via HDFC Corporate ACH transfer',
    [
      { accountCode: '4001', debit: 143450, credit: 0, narration: 'Gross Monthly Faculty Salaries' },
      { accountCode: '1001', debit: 0, credit: 117175, narration: 'Net Bank Disbursal ACH' },
      { accountCode: '2002', debit: 0, credit: 11930, narration: 'EPF (12%) & PT Statutory Dues' },
      { accountCode: '2003', debit: 0, credit: 14345, narration: 'TDS Income Tax Withholding' },
    ]
  ),
];

interface DraftLine {
  accountCode: string;
  debit: string;
  credit: string;
  narration: string;
}

const createDefaultLines = (): DraftLine[] => [
  { accountCode: '1001', debit: '', credit: '', narration: '' },
  { accountCode: '3001', debit: '', credit: '', narration: '' },
];

export function DoubleEntryLedgerViewer({
  initialVouchers,
}: {
  initialVouchers?: JournalVoucher[];
}) {
  const [vouchers, setVouchers] = useState<JournalVoucher[]>(
    initialVouchers && initialVouchers.length > 0 ? initialVouchers : SAMPLE_VOUCHERS
  );
  const [viewMode, setViewMode] = useState<'daybook' | 'trial-balance'>('daybook');
  const [typeFilter, setTypeFilter] = useState<'all' | 'receipt' | 'payment' | 'journal'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual Voucher Composer modal state
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  useEscapeKey(isComposerOpen, () => setIsComposerOpen(false));
  const [voucherType, setVoucherType] = useState<'receipt' | 'payment' | 'journal'>('journal');
  const [voucherDate, setVoucherDate] = useState('2026-12-02');
  const [narration, setNarration] = useState('');
  const [draftLines, setDraftLines] = useState<DraftLine[]>(createDefaultLines);
  const seqRef = useRef(1);

  const trialBalance = useMemo(() => calculateTrialBalance(vouchers), [vouchers]);

  const filteredVouchers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (typeFilter !== 'all' && v.voucherType !== typeFilter) return false;
      if (!q) return true;
      return (
        v.voucherNumber.toLowerCase().includes(q) ||
        v.narration.toLowerCase().includes(q) ||
        v.lines.some(
          (l) =>
            l.accountName.toLowerCase().includes(q) ||
            l.accountCode.toLowerCase().includes(q) ||
            (l.narration || '').toLowerCase().includes(q)
        )
      );
    });
  }, [vouchers, typeFilter, searchQuery]);

  const draftTotals = useMemo(() => {
    return draftLines.reduce(
      (acc, l) => ({
        debit: acc.debit + Math.round(Number(l.debit) || 0),
        credit: acc.credit + Math.round(Number(l.credit) || 0),
      }),
      { debit: 0, credit: 0 }
    );
  }, [draftLines]);

  const draftDifference = Math.abs(draftTotals.debit - draftTotals.credit);
  const canPostVoucher =
    narration.trim().length >= 3 &&
    draftTotals.debit > 0 &&
    draftTotals.debit === draftTotals.credit;

  const handleUpdateLine = (idx: number, field: keyof DraftLine, value: string) => {
    setDraftLines((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, [field]: value } : line))
    );
  };

  const handleAddLine = () => {
    setDraftLines((prev) => [
      ...prev,
      { accountCode: '4003', debit: '', credit: '', narration: '' },
    ]);
  };

  const handleRemoveLine = (idx: number) => {
    if (draftLines.length <= 2) return;
    setDraftLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePostVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPostVoucher) {
      toast.error('Voucher must have narration and strictly balanced Debits = Credits > 0.');
      return;
    }

    const prefix = voucherType === 'receipt' ? 'RCPT' : voucherType === 'payment' ? 'PYMT' : 'JV';
    const seq = String(seqRef.current++).padStart(4, '0');
    const voucherNo = `${prefix}/2026/${seq}`;

    const created = createJournalVoucher(
      voucherNo,
      voucherDate || '2026-12-02',
      voucherType,
      narration.trim(),
      draftLines
        .map((l) => ({
          accountCode: l.accountCode,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          narration: l.narration.trim() || undefined,
        }))
        .filter((l) => l.debit > 0 || l.credit > 0)
    );

    if (!created.isBalanced) {
      toast.error('Accounting safeguard triggered: Debit sum does not match Credit sum.');
      return;
    }

    setVouchers((prev) => [created, ...prev]);
    setIsComposerOpen(false);
    setNarration('');
    setDraftLines(createDefaultLines());
    toast.success(`Posted balanced ${voucherType.toUpperCase()} voucher ${voucherNo}.`);
  };

  const handleDownloadTrialBalanceCsv = () => {
    const csv = serializeTrialBalanceCsv(trialBalance.items);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'school_trial_balance_2026.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('Trial Balance CSV exported for CA audit verification.');
  };

  return (
    <div className="space-y-4">
      <Card className="bg-white border-slate-200">
        <CardHeader className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-indigo-600" />
              <CardTitle className="text-sm font-bold text-slate-900">
                School General Ledger &amp; Double-Entry Trial Balance
              </CardTitle>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Strict mathematical equality &bull; Debit Sum = Credit Sum &bull; Compatible with Indian Chartered Accounting Standards
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={trialBalance.isBalanced ? 'success' : 'destructive'}
              className="text-xs gap-1 py-1"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {trialBalance.isBalanced
                ? `Trial Balance Balanced (${formatCurrency(trialBalance.totalDebit)})`
                : `Variance Detected (${formatCurrency(Math.abs(trialBalance.totalDebit - trialBalance.totalCredit))})`}
            </Badge>
            <Button
              size="sm"
              className="text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={() => setIsComposerOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" /> Post Manual Voucher
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1.5 text-slate-700 hover:text-emerald-700"
              onClick={handleDownloadTrialBalanceCsv}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Trial Balance CSV
            </Button>
            <a href="/api/accounting/tally-export" download>
              <Button size="sm" variant="outline" className="text-xs gap-1.5 text-slate-700 hover:text-indigo-600">
                <Download className="h-3.5 w-3.5 text-indigo-600" /> Tally Prime XML
              </Button>
            </a>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          {/* Trial Balance Summary Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200">
              <span className="text-[10px] text-emerald-800 uppercase font-bold block">Total Debit Balance</span>
              <span className="text-lg font-bold text-emerald-900">
                {formatCurrency(trialBalance.totalDebit)}
              </span>
              <span className="text-[10px] text-emerald-700 block mt-0.5">Bank Assets &amp; Operating Expenses</span>
            </div>

            <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200">
              <span className="text-[10px] text-blue-800 uppercase font-bold block">Total Credit Balance</span>
              <span className="text-lg font-bold text-blue-900">
                {formatCurrency(trialBalance.totalCredit)}
              </span>
              <span className="text-[10px] text-blue-700 block mt-0.5">Tuition Incomes &amp; Statutory Payables</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Trial Balance Variance</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-lg font-bold text-slate-900">
                  {formatCurrency(Math.abs(trialBalance.totalDebit - trialBalance.totalCredit))}
                </span>
                <Badge variant="outline" className="text-[10px] text-emerald-700 border-emerald-300">
                  {trialBalance.isBalanced ? 'Perfect Match' : 'Check Entries'}
                </Badge>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {vouchers.length} Verified Journal Vouchers
              </span>
            </div>
          </div>

          {/* Controls: Daybook vs Trial Balance + Search & Type Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
            <div className="inline-flex rounded-lg bg-slate-100 p-1 w-fit">
              <button
                type="button"
                onClick={() => setViewMode('daybook')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === 'daybook'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Journal Daybook ({filteredVouchers.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('trial-balance')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === 'trial-balance'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chart of Accounts Trial Balance ({CHART_OF_ACCOUNTS.length})
              </button>
            </div>

            {viewMode === 'daybook' && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search vouchers"
                    placeholder="Search voucher no., narration, ledger..."
                    className="pl-8 h-8 text-xs w-60"
                  />
                </div>
                <div className="flex items-center gap-1">
                  {(['all', 'receipt', 'payment', 'journal'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTypeFilter(t)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize border ${
                        typeFilter === t
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Journal Daybook Table */}
          {viewMode === 'daybook' ? (
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-blue-600" />
                Journal Vouchers (Daybook Audited)
              </div>

              {filteredVouchers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl space-y-2">
                  <p>No vouchers matched your search or voucher type filter.</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setTypeFilter('all');
                    }}
                    className="text-xs"
                  >
                    Reset Filters
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredVouchers.map((v) => (
                    <div key={v.voucherNumber} className="border border-slate-200 rounded-xl overflow-hidden text-xs bg-white shadow-2xs">
                      <div className="bg-slate-50 p-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-blue-600">{v.voucherNumber}</span>
                          <Badge variant="outline" className="uppercase text-[10px] font-mono">
                            {v.voucherType}
                          </Badge>
                          <span className="text-slate-500">{v.date}</span>
                        </div>
                        <span className="text-slate-700 font-medium text-[11px] truncate max-w-md">
                          {v.narration}
                        </span>
                        <Badge variant={v.isBalanced ? 'success' : 'destructive'} className="text-[10px]">
                          Balanced ({formatCurrency(v.totalDebit)})
                        </Badge>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="text-[10px] text-slate-400 border-b border-slate-100 bg-slate-50/50">
                            <tr>
                              <th className="py-1.5 px-3">Account Code &amp; Name</th>
                              <th className="py-1.5 px-3">Particulars / Sub-ledger</th>
                              <th className="py-1.5 px-3 text-right">Debit (INR)</th>
                              <th className="py-1.5 px-3 text-right">Credit (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {v.lines.map((line, lIdx) => (
                              <tr key={lIdx} className="hover:bg-slate-50/50">
                                <td className="py-2 px-3 font-medium text-slate-900">
                                  <span className="font-mono text-slate-400 mr-2">{line.accountCode}</span>
                                  {line.accountName}
                                </td>
                                <td className="py-2 px-3 text-slate-500 text-[11px]">
                                  {line.narration || '-'}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-semibold text-slate-800">
                                  {line.debit > 0 ? formatCurrency(line.debit) : '-'}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-semibold text-slate-800">
                                  {line.credit > 0 ? formatCurrency(line.credit) : '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Account Head</th>
                    <th className="py-2.5 px-3">Classification</th>
                    <th className="py-2.5 px-3 text-right">Total Debit</th>
                    <th className="py-2.5 px-3 text-right">Total Credit</th>
                    <th className="py-2.5 px-3 text-right">Net Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trialBalance.items.map((item) => (
                    <tr key={item.accountCode} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-600">{item.accountCode}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{item.accountName}</td>
                      <td className="py-2.5 px-3">
                        <Badge variant="outline" className="uppercase text-[10px]">
                          {item.type}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {item.debitTotal > 0 ? formatCurrency(item.debitTotal) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {item.creditTotal > 0 ? formatCurrency(item.creditTotal) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        {formatCurrency(item.netBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900">
                  <tr>
                    <td colSpan={3} className="py-2.5 px-3 text-right uppercase text-[11px]">
                      Consolidated Ledger Totals
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                      {formatCurrency(trialBalance.totalDebit)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-blue-700">
                      {formatCurrency(trialBalance.totalCredit)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                      Var: {formatCurrency(Math.abs(trialBalance.totalDebit - trialBalance.totalCredit))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manual Double-Entry Voucher Composer Modal */}
      {isComposerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Post Manual Double-Entry Voucher</h2>
                <p className="text-xs text-slate-500">
                  Record adjustments, petty cash expenses, utility bills, or inter-bank transfers with Debit = Credit validation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close voucher composer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePostVoucher} className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Voucher Type</label>
                  <select
                    value={voucherType}
                    onChange={(e) => setVoucherType(e.target.value as 'receipt' | 'payment' | 'journal')}
                    className="w-full h-9 rounded-md border border-slate-300 px-2.5 text-xs bg-white"
                  >
                    <option value="journal">Journal (Adjustment)</option>
                    <option value="payment">Payment (Disbursement)</option>
                    <option value="receipt">Receipt (Inflow)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Posting Date</label>
                  <Input
                    type="date"
                    value={voucherDate}
                    onChange={(e) => setVoucherDate(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Narration / Audit Note</label>
                  <Input
                    value={narration}
                    onChange={(e) => setNarration(e.target.value)}
                    placeholder="e.g. BSES Electricity Bill Nov 2026"
                    className="h-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Ledger Entry Lines</span>
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={handleAddLine}>
                    <Plus className="h-3 w-3" /> Add Line
                  </Button>
                </div>

                <div className="space-y-2">
                  {draftLines.map((line, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
                      <div className="sm:col-span-5">
                        <select
                          value={line.accountCode}
                          onChange={(e) => handleUpdateLine(idx, 'accountCode', e.target.value)}
                          className="w-full h-8 rounded-md border border-slate-300 px-2 text-xs bg-white"
                        >
                          {CHART_OF_ACCOUNTS.map((acc) => (
                            <option key={acc.code} value={acc.code}>
                              {acc.code} &mdash; {acc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          value={line.narration}
                          onChange={(e) => handleUpdateLine(idx, 'narration', e.target.value)}
                          placeholder="Line particulars..."
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          type="number"
                          min="0"
                          value={line.debit}
                          onChange={(e) => handleUpdateLine(idx, 'debit', e.target.value)}
                          placeholder="Debit ₹"
                          className="h-8 text-xs font-mono bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-1">
                        <Input
                          type="number"
                          min="0"
                          value={line.credit}
                          onChange={(e) => handleUpdateLine(idx, 'credit', e.target.value)}
                          placeholder="Credit ₹"
                          className="h-8 text-xs font-mono bg-white"
                        />
                        {draftLines.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            aria-label="Remove line"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center gap-4 font-mono">
                  <span>Debit: <strong className="text-emerald-700">{formatCurrency(draftTotals.debit)}</strong></span>
                  <span>Credit: <strong className="text-blue-700">{formatCurrency(draftTotals.credit)}</strong></span>
                </div>
                {canPostVoucher ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Balanced &amp; Ready to Post
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {draftTotals.debit === 0
                      ? 'Enter debit & credit amounts'
                      : `Out of balance by ${formatCurrency(draftDifference)}`}
                  </span>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsComposerOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!canPostVoucher}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Post Balanced Voucher
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
