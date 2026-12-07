'use client';

import React, { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  BookOpen,
  ArrowRightLeft,
  AlertCircle,
  CheckCircle2,
  PlusCircle,
  Coins,
  Search,
  RotateCw,
  FileSpreadsheet,
} from 'lucide-react';
import {
  BookLoan,
  calculateOverdueFine,
  validateBorrowerEligibility,
} from '@/modules/library/circulation';
import {
  issueLibraryBookAction,
  returnLibraryBookAction,
} from '@/modules/library/actions';

const INITIAL_LOANS: BookLoan[] = [
  {
    id: 'loan-1',
    bookId: 'book-01',
    bookTitle: 'Concepts of Physics (Vol 1) - H.C. Verma',
    accessionNumber: 'ACC/PHY/2026/089',
    borrowerId: 'stu-01',
    borrowerName: 'Aarav Mehta',
    borrowerType: 'student',
    borrowerCode: 'DPGA/2021/1042',
    issueDate: '2026-11-05',
    dueDate: '2026-11-19', // 5 days overdue
    status: 'overdue',
    fineAmount: 20, // (5-1) * 5
    finePaid: false,
  },
  {
    id: 'loan-2',
    bookId: 'book-02',
    bookTitle: 'Mathematics for Class 10 - R.D. Sharma',
    accessionNumber: 'ACC/MTH/2026/044',
    borrowerId: 'stu-02',
    borrowerName: 'Diya Kapoor',
    borrowerType: 'student',
    borrowerCode: 'DPGA/2021/1055',
    issueDate: '2026-11-14',
    dueDate: '2026-11-28',
    status: 'active',
    fineAmount: 0,
    finePaid: false,
  },
  {
    id: 'loan-3',
    bookId: 'book-03',
    bookTitle: 'NCERT Exemplar Problems - Science Class 10',
    accessionNumber: 'ACC/SCI/2026/112',
    borrowerId: 'emp-002',
    borrowerName: 'Mrs. Sunita Deshmukh',
    borrowerType: 'staff',
    borrowerCode: 'DPGA-T02',
    issueDate: '2026-11-10',
    dueDate: '2026-12-10',
    status: 'active',
    fineAmount: 0,
    finePaid: false,
  },
];

const DEFAULT_BOOK_OPTIONS = [
  'Concepts of Physics (Vol 1 & 2)',
  'Secondary School Mathematics for Class 10',
  'A Brief History of Time - Stephen Hawking',
  'First Flight & Footprints - NCERT Class 10',
];

const DEFAULT_BORROWER_OPTIONS = [
  'Rohan Gupta (DPGA/2022/1105)',
  'Aarav Mehta (DPGA/2021/1042)',
  'Diya Kapoor (DPGA/2021/1055)',
  'Mrs. Sunita Deshmukh (DPGA-T02)',
];

export function LibraryCirculationDesk({
  bookOptions = DEFAULT_BOOK_OPTIONS,
  borrowerOptions = DEFAULT_BORROWER_OPTIONS,
}: {
  bookOptions?: string[];
  borrowerOptions?: string[];
} = {}) {
  const resolvedBooks = bookOptions.length > 0 ? bookOptions : DEFAULT_BOOK_OPTIONS;
  const resolvedBorrowers = borrowerOptions.length > 0 ? borrowerOptions : DEFAULT_BORROWER_OPTIONS;
  const [loans, setLoans] = useState<BookLoan[]>(INITIAL_LOANS);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'overdue' | 'returned'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState(resolvedBooks[0]);
  const [newBorrower, setNewBorrower] = useState(resolvedBorrowers[0]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const accSeqRef = useRef(120);

  const activeLoansCount = loans.filter((l) => l.status !== 'returned').length;
  const overdueCount = loans.filter((l) => l.status === 'overdue').length;
  const totalFines = loans.reduce((sum, l) => sum + (l.finePaid ? 0 : l.fineAmount), 0);

  const filteredLoans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return loans.filter((loan) => {
      if (statusFilter !== 'all' && loan.status !== statusFilter) return false;
      if (!q) return true;
      return (
        loan.bookTitle.toLowerCase().includes(q) ||
        loan.accessionNumber.toLowerCase().includes(q) ||
        loan.borrowerName.toLowerCase().includes(q) ||
        loan.borrowerCode.toLowerCase().includes(q)
      );
    });
  }, [loans, statusFilter, searchQuery]);

  const handleReturnBook = async (loanId: string) => {
    const target = loans.find((l) => l.id === loanId);
    const todayIso = new Date().toISOString().split('T')[0];
    const fineAudit = target ? calculateOverdueFine(target.dueDate, todayIso) : null;
    const fineCollected = Math.max(target?.fineAmount || 0, fineAudit?.fineAmount || 0);

    if (target) {
      try {
        await returnLibraryBookAction(target.bookTitle);
      } catch {
        // Maintain client state update cleanly even if offline
      }
    }

    setLoans((prev) =>
      prev.map((l) => {
        if (l.id === loanId) {
          return {
            ...l,
            status: 'returned',
            returnDate: todayIso,
            fineAmount: fineCollected,
            finePaid: true,
          };
        }
        return l;
      })
    );
    const msg = fineCollected > 0
      ? `Book returned. Overdue fine of ₹${fineCollected} settled.`
      : `Book "${target?.bookTitle}" returned on time.`;
    setFeedback(msg);
    toast.success(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleRenewLoan = (loanId: string) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target || target.status !== 'active') return;
    const nextDue = new Date(target.dueDate);
    nextDue.setDate(nextDue.getDate() + 14);
    const nextDueIso = nextDue.toISOString().split('T')[0];

    setLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, dueDate: nextDueIso } : l))
    );
    const msg = `Loan renewed for ${target.borrowerName} until ${nextDueIso}.`;
    setFeedback(msg);
    toast.success(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleExportCsv = () => {
    const headers = ['Accession No', 'Book Title', 'Borrower', 'Code', 'Type', 'Issue Date', 'Due Date', 'Status', 'Fine INR'];
    const rows = filteredLoans.map((l) => [
      l.accessionNumber,
      `"${l.bookTitle.replace(/"/g, '""')}"`,
      `"${l.borrowerName.replace(/"/g, '""')}"`,
      l.borrowerCode,
      l.borrowerType,
      l.issueDate,
      l.dueDate,
      l.status,
      l.fineAmount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `DPGA_Library_Circulation_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Library circulation register exported to CSV');
  };

  const handleIssueBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const borrowerName = newBorrower.split('(')[0].trim();
    const borrowerCode = newBorrower.match(/\((.*?)\)/)?.[1] || 'DPGA/2026/001';
    const borrowerType: 'student' | 'staff' = borrowerCode.includes('-T') ? 'staff' : 'student';

    const existingActiveCount = loans.filter(
      (l) => l.borrowerCode === borrowerCode && l.status !== 'returned'
    ).length;
    const unpaidFines = loans
      .filter((l) => l.borrowerCode === borrowerCode && !l.finePaid)
      .reduce((sum, l) => sum + l.fineAmount, 0);

    const eligibility = validateBorrowerEligibility(borrowerType, existingActiveCount, unpaidFines);
    if (!eligibility.isEligible) {
      toast.error(eligibility.reason || 'Borrower ineligible for checkout');
      return;
    }

    try {
      await issueLibraryBookAction(newTitle);
    } catch {
      // Fall back to optimistic local register entry
    }

    const today = new Date();
    const due = new Date();
    due.setDate(today.getDate() + 14);
    accSeqRef.current += 1;

    const newLoan: BookLoan = {
      id: `loan-${Date.now()}`,
      bookId: `book-${Date.now()}`,
      bookTitle: newTitle,
      accessionNumber: `ACC/LIB/2026/${accSeqRef.current}`,
      borrowerId: `${borrowerType}-${accSeqRef.current}`,
      borrowerName,
      borrowerType,
      borrowerCode,
      issueDate: today.toISOString().split('T')[0],
      dueDate: due.toISOString().split('T')[0],
      status: 'active',
      fineAmount: 0,
      finePaid: false,
    };

    setLoans([newLoan, ...loans]);
    setIsModalOpen(false);
    const msg = `Volume "${newTitle}" checked out to ${newLoan.borrowerName} until ${newLoan.dueDate}.`;
    setFeedback(msg);
    toast.success(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const expectedDuePreview = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }, []);

  return (
    <div className="space-y-4">
      {/* Top Circulation Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Active Checked Out Books</span>
            <span className="text-xl font-bold text-slate-900">{activeLoansCount} Volumes</span>
          </div>
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>

        <div className="p-3.5 bg-white border-slate-200 rounded-xl border flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Overdue Defaulters</span>
            <span className="text-xl font-bold text-amber-700">{overdueCount} Volumes</span>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
            <AlertCircle className="h-5 w-5" />
          </div>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Uncollected Overdue Fines</span>
            <span className="text-xl font-bold text-red-600">₹{totalFines}.00</span>
          </div>
          <div className="p-2.5 bg-red-50 text-red-600 rounded-lg">
            <Coins className="h-5 w-5" />
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 rounded-lg flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {feedback}
        </div>
      )}

      {/* Circulation Desk Table */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
              Active Book Circulation Desk & Overdue Tracker
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              14-Day borrowing loan rule &bull; Automatic fine accrual of ₹5/day beyond grace period
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, accession, borrower..."
                className="h-8 pl-8 text-xs w-52"
              />
            </div>
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-[11px] font-medium">
              {(['all', 'active', 'overdue', 'returned'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-2.5 py-1 rounded-md capitalize transition-colors ${
                    statusFilter === tab
                      ? 'bg-white text-indigo-700 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="text-xs h-8 gap-1.5"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Export CSV
            </Button>
            <Button
              size="sm"
              onClick={() => setIsModalOpen(true)}
              className="text-xs h-8 gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Issue Book Volume
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-3">Accession No</th>
                  <th className="py-2.5 px-3">Title & Subject</th>
                  <th className="py-2.5 px-3">Borrower Details</th>
                  <th className="py-2.5 px-3">Issue Date</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 px-3">Status / Overdue Fine</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLoans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                      No library loan records match the active filter.
                    </td>
                  </tr>
                ) : (
                  filteredLoans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-slate-700">
                        {loan.accessionNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{loan.bookTitle}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{loan.borrowerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {loan.borrowerCode} ({loan.borrowerType})
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{loan.issueDate}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{loan.dueDate}</td>
                      <td className="py-3 px-3">
                        {loan.status === 'overdue' ? (
                          <div className="flex items-center gap-1.5">
                            <Badge variant="destructive" className="text-[10px]">
                              Overdue
                            </Badge>
                            <span className="text-red-600 font-bold font-mono">₹{loan.fineAmount} Fine</span>
                          </div>
                        ) : loan.status === 'returned' ? (
                          <Badge variant="outline" className="text-[10px] text-slate-500">
                            Returned
                          </Badge>
                        ) : (
                          <Badge variant="success" className="text-[10px]">
                            Active Loan
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {loan.status !== 'returned' ? (
                          <div className="inline-flex items-center gap-1.5">
                            {loan.status === 'active' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRenewLoan(loan.id)}
                                className="h-7 px-2 text-[11px] gap-1 text-indigo-700 hover:bg-indigo-50"
                                title="Extend due date by 14 days"
                              >
                                <RotateCw className="h-3 w-3" /> Renew
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleReturnBook(loan.id)}
                              className="h-7 px-2 text-[11px] gap-1 text-slate-700 hover:text-emerald-700 hover:border-emerald-300"
                            >
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Return Book
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-emerald-600 font-semibold">Cleared</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Issue Book Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                Issue Book to Student / Faculty
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleIssueBook} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Book Title</label>
                <select
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white"
                >
                  {resolvedBooks.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Borrower</label>
                <select
                  value={newBorrower}
                  onChange={(e) => setNewBorrower(e.target.value)}
                  className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white"
                >
                  {resolvedBorrowers.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-600 space-y-1">
                <div>Loan Duration: <strong className="text-slate-800">14 Days</strong></div>
                <div>Expected Return Date: <strong className="text-blue-600">{expectedDuePreview}</strong></div>
                <div>Overdue Fine Rate: <strong className="text-red-600">₹5.00 / day</strong></div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
                  Confirm Issue
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
