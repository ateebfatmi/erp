'use client';

import React, { useState } from 'react';
import { Printer, X, CreditCard } from 'lucide-react';
import { useEscapeKey } from '@/lib/hooks/use-escape-key';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { FeeTransaction } from '@/lib/database/types';

export interface FeeReceiptData {
  receiptNo: string;
  receiptDate: string;
  studentName: string;
  admissionNo: string;
  className: string;
  sectionName: string;
  fatherName: string;
  termName: string;
  academicYear: string;
  paymentMode: 'UPI' | 'NetBanking' | 'Cash' | 'Cheque' | 'Credit Card';
  transactionRef: string;
  items: {
    head: string;
    amount: number;
  }[];
  discountAmount: number;
  totalPaid: number;
  balanceDue: number;
  cashierName: string;
}

interface TriplicateFeeReceiptModalProps {
  receipt: FeeReceiptData;
  onClose: () => void;
}

export function TriplicateFeeReceiptModal({ receipt, onClose }: TriplicateFeeReceiptModalProps) {
  useEscapeKey(true, onClose);
  const handlePrint = () => {
    window.print();
  };

  const renderSingleSlip = (copyType: 'PARENT COPY' | 'SCHOOL ACCOUNTS COPY' | 'BANK / CASHIER COPY') => (
    <div className="border border-slate-800 p-4 rounded-md bg-white text-slate-900 text-[10px] space-y-2 relative avoid-break">
      {/* Copy Type Header Watermark */}
      <div className="flex items-center justify-between border-b border-slate-300 pb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="h-6 w-6 rounded bg-slate-900 text-white flex items-center justify-center font-bold text-[10px]">
            DP
          </div>
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-tight text-slate-900">
              Delhi Public Global Academy
            </h4>
            <p className="text-[9px] text-slate-500">
              CBSE Affil. No: 2130048 &bull; Vasant Kunj, New Delhi
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[9px] font-bold uppercase tracking-wider text-slate-800">
            {copyType}
          </span>
          <p className="font-mono text-[9px] text-slate-600 font-semibold mt-0.5">
            {receipt.receiptNo}
          </p>
        </div>
      </div>

      {/* Meta Grid */}
      <div className="grid grid-cols-4 gap-2 text-[9px] py-1 border-b border-slate-200">
        <div>
          <span className="text-slate-400 block">Student:</span>
          <span className="font-bold text-slate-900">{receipt.studentName}</span>
        </div>
        <div>
          <span className="text-slate-400 block">Adm No:</span>
          <span className="font-mono font-semibold text-slate-800">{receipt.admissionNo}</span>
        </div>
        <div>
          <span className="text-slate-400 block">Class & Sec:</span>
          <span className="font-semibold text-slate-800">{receipt.className} - {receipt.sectionName}</span>
        </div>
        <div>
          <span className="text-slate-400 block">Date & Term:</span>
          <span className="font-semibold text-slate-800">{receipt.receiptDate} ({receipt.termName})</span>
        </div>
      </div>

      {/* Fee Items Table */}
      <table className="w-full text-left text-[9px]">
        <thead>
          <tr className="border-b border-slate-300 text-slate-500 font-bold uppercase">
            <th className="py-1">Fee Description</th>
            <th className="py-1 text-right w-24">Amount (₹)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {receipt.items.map((it, idx) => (
            <tr key={idx}>
              <td className="py-1 text-slate-800">{it.head}</td>
              <td className="py-1 text-right font-mono font-medium">{formatCurrency(it.amount)}</td>
            </tr>
          ))}
          {receipt.discountAmount > 0 && (
            <tr className="text-emerald-700 font-medium">
              <td className="py-1">Merit / Sibling Concession</td>
              <td className="py-1 text-right font-mono">- {formatCurrency(receipt.discountAmount)}</td>
            </tr>
          )}
        </tbody>
        <tfoot className="border-t-2 border-slate-800 font-bold">
          <tr>
            <td className="py-1 text-slate-900 uppercase">Total Amount Paid ({receipt.paymentMode})</td>
            <td className="py-1 text-right font-mono text-slate-900 text-[10px]">{formatCurrency(receipt.totalPaid)}</td>
          </tr>
        </tfoot>
      </table>

      {/* Signatures & Verification Bar */}
      <div className="pt-2 flex items-end justify-between text-[8px] text-slate-500">
        <div>
          <p>Txn Ref: <span className="font-mono text-slate-700">{receipt.transactionRef}</span></p>
          <p className="italic">Computer-generated institutional receipt. No revenue stamp required.</p>
        </div>
        <div className="text-center">
          <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 px-4">
            {receipt.cashierName}
          </p>
          <p className="text-[8px] text-slate-400">Cashier / Accounts Officer</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 p-6 my-8 animate-in zoom-in-95 duration-150">
        {/* Action Controls (Hidden on Print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200 no-print">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Official Triplicate Fee Receipt #{receipt.receiptNo}
              </h3>
              <p className="text-xs text-slate-500">A4 3-Part Perforated Voucher Sheet</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handlePrint}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 gap-1.5 shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Triplicate (A4)</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs h-8 text-slate-600"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Close
            </Button>
          </div>
        </div>

        {/* PRINTABLE A4 CANVAS */}
        <div className="printable-document space-y-4 font-sans">
          {/* Part 1: Parent Copy */}
          {renderSingleSlip('PARENT COPY')}

          {/* Perforated Divider 1 */}
          <div className="relative text-center border-t-2 border-dashed border-slate-400 my-2 no-print">
            <span className="bg-white px-3 text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest relative -top-2">
              ✂ Perforated Tear Line — Accounts Copy Below ✂
            </span>
          </div>

          {/* Part 2: Accounts Archive Copy */}
          {renderSingleSlip('SCHOOL ACCOUNTS COPY')}

          {/* Perforated Divider 2 */}
          <div className="relative text-center border-t-2 border-dashed border-slate-400 my-2 no-print">
            <span className="bg-white px-3 text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest relative -top-2">
              ✂ Perforated Tear Line — Bank / Counterfoil Copy Below ✂
            </span>
          </div>

          {/* Part 3: Bank / Counterfoil Copy */}
          {renderSingleSlip('BANK / CASHIER COPY')}
        </div>
      </div>
    </div>
  );
}

const PAYMENT_MODE_LABELS: Record<string, FeeReceiptData['paymentMode']> = {
  upi: 'UPI',
  razorpay: 'Credit Card',
  cash: 'Cash',
  cheque: 'Cheque',
  bank_transfer: 'NetBanking',
  dd: 'Cheque',
};

export function buildFeeReceiptFromTransaction(
  tx: FeeTransaction,
  overrides?: Partial<FeeReceiptData>
): FeeReceiptData {
  const tuitionPart = Math.round(tx.total_amount * 0.75);
  const facilityPart = tx.total_amount - tuitionPart;

  const resolvedStudentName = overrides?.studentName || tx.student_name || 'Aarav Mehta';
  const surname = resolvedStudentName.trim().split(' ').slice(-1)[0] || 'Mehta';
  const defaultFatherName =
    resolvedStudentName === 'Aarav Mehta' || resolvedStudentName === 'Diya Mehta'
      ? 'Shri Rajesh Mehta'
      : `Shri ${surname}`;

  return {
    receiptNo: tx.receipt_number,
    receiptDate: formatDate(tx.recorded_at),
    studentName: resolvedStudentName,
    admissionNo: overrides?.admissionNo || tx.admission_number || 'DPGA/2021/1042',
    className: 'Class 10',
    sectionName: 'A',
    fatherName: defaultFatherName,
    termName: 'Quarter 4 (AY 2025-26)',
    academicYear: '2025-26',
    paymentMode: PAYMENT_MODE_LABELS[tx.payment_method] || 'UPI',
    transactionRef: tx.reference_number || tx.razorpay_payment_id || tx.receipt_number,
    items: [
      { head: 'Academic Tuition Fee', amount: tuitionPart },
      { head: 'Science Lab & Smart Class Facility Charge', amount: facilityPart },
    ],
    discountAmount: 0,
    totalPaid: tx.total_amount,
    balanceDue: 0,
    cashierName: 'R. K. Tiwari (Sr. Accountant)',
    ...overrides,
  };
}

export function TriplicateReceiptTriggerButton({
  tx,
  studentName,
  admissionNumber,
  className = 'Class 10',
  sectionName = 'A',
  compact = true,
}: {
  tx: FeeTransaction;
  studentName?: string;
  admissionNumber?: string;
  className?: string;
  sectionName?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const receipt = buildFeeReceiptFromTransaction(tx, {
    studentName: studentName || tx.student_name,
    admissionNo: admissionNumber || tx.admission_number,
    className,
    sectionName,
  });

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold text-[11px] cursor-pointer"
        >
          <Printer className="h-3 w-3" />
          Triplicate
        </button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setOpen(true)}
          className="text-xs gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50 cursor-pointer"
        >
          <Printer className="h-3 w-3" /> Print Triplicate
        </Button>
      )}
      {open && <TriplicateFeeReceiptModal receipt={receipt} onClose={() => setOpen(false)} />}
    </>
  );
}

