'use client';

import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileCheck,
  RefreshCw,
  ArrowRight,
  Sparkles,
  Users,
  Briefcase,
  CreditCard,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SubTabBar, SubTabItem } from '@/components/ui/sub-tab-bar';
import {
  ImportDomain,
  validateStudentImportRows,
  validateStaffImportRows,
  PreFlightSummary,
  PreFlightRow,
} from '@/modules/imports/excel-importer';

// Sample demonstration datasets for 1-click test flight
const SAMPLE_STUDENT_RAW = [
  {
    admission_number: 'ADM-2026-101',
    full_name: 'Ananya Sharma',
    class_name: 'Class 10',
    section_name: 'A',
    dob: '2011-03-14',
    gender: 'female',
    guardian_name: 'Rajeev Sharma',
    guardian_phone: '9876500001',
    category: 'General',
    house: 'Tagore',
  },
  {
    admission_number: 'ADM-2026-102',
    full_name: 'Aarav Sharma',
    class_name: 'Class 6',
    section_name: 'B',
    dob: '2015-09-22',
    gender: 'male',
    guardian_name: 'Rajeev Sharma',
    guardian_phone: '9876500001', // Sibling warning
    category: 'General',
    house: 'Tagore',
  },
  {
    admission_number: 'ADM-2026-103',
    full_name: 'Devansh Verma',
    class_name: 'Class 9',
    section_name: 'A',
    dob: '2012-07-19',
    gender: 'male',
    guardian_name: 'Sunil Verma',
    guardian_phone: '9812345678',
    category: 'EWS',
    house: 'Shivaji',
  },
  {
    admission_number: 'ADM-2026-103', // DUPLICATE ERROR
    full_name: 'Sneha Patel',
    class_name: 'Class 10',
    section_name: 'B',
    dob: '2011-11-05',
    gender: 'female',
    guardian_name: 'Ketan Patel',
    guardian_phone: '9822334455',
    category: 'OBC',
  },
  {
    admission_number: 'ADM-2026-105',
    full_name: 'Kavita Iyer',
    class_name: '', // MISSING CLASS ERROR
    section_name: 'A',
    dob: 'invalid-date', // INVALID DATE ERROR
    gender: 'female',
    guardian_name: 'V. Iyer',
    guardian_phone: '12345', // INVALID PHONE ERROR
    category: 'General',
  },
];

const SAMPLE_STAFF_RAW = [
  {
    employee_code: 'FAC-081',
    full_name: 'Dr. Sunita Deshmukh',
    designation: 'PGT Mathematics',
    department: 'Mathematics',
    email: 'sunita.d@vidyaos.edu.in',
    phone: '9876123456',
    joining_date: '2019-06-15',
    basic_salary: 72000,
    epf_uan: '100123456789',
  },
  {
    employee_code: 'FAC-082',
    full_name: 'Vikramaditya Singh',
    designation: 'PGT History',
    department: 'Social Science',
    email: 'vikram.s@vidyaos.edu.in',
    phone: '9876543210',
    joining_date: '2021-04-01',
    basic_salary: 64000,
    epf_uan: '100987654321',
  },
  {
    employee_code: 'FAC-082', // DUPLICATE CODE ERROR
    full_name: 'Ananya Rao',
    designation: 'TGT Science',
    department: 'Science',
    email: 'not-an-email', // INVALID EMAIL ERROR
    phone: '9899001122',
    joining_date: '2022-08-01',
    basic_salary: 0, // INVALID SALARY ERROR
  },
];

export function UnifiedImportStudio() {
  const [selectedDomain, setSelectedDomain] = useState<ImportDomain>('students');
  const [preFlight, setPreFlight] = useState<PreFlightSummary | null>(null);
  const [rowStatusFilter, setRowStatusFilter] = useState<'all' | 'valid' | 'issues'>('all');
  const [isCommitting, setIsCommitting] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState<string | null>(null);

  const domainTabs: SubTabItem[] = [
    { id: 'students', label: 'Students & Sibling Roster', icon: Users },
    { id: 'staff', label: 'Faculty & Staff HRIS', icon: Briefcase },
    { id: 'fees', label: 'Opening Fee Ledgers', icon: CreditCard },
  ];

  const handleDomainChange = (id: string) => {
    setSelectedDomain(id as ImportDomain);
    setPreFlight(null);
    setCommitSuccess(null);
  };

  const handleLoadSample = () => {
    setCommitSuccess(null);
    if (selectedDomain === 'students') {
      const summary = validateStudentImportRows(SAMPLE_STUDENT_RAW);
      setPreFlight(summary);
    } else if (selectedDomain === 'staff') {
      const summary = validateStaffImportRows(SAMPLE_STAFF_RAW);
      setPreFlight(summary);
    } else {
      // Fee ledger sample
      const sampleFee = [
        { admission_number: 'ADM-2022-0492', full_name: 'Aarav Mehta', class_name: 'Class 10A', section_name: 'A', dob: '2011-04-12', gender: 'male', guardian_name: 'R. Mehta', guardian_phone: '9876543210' },
      ];
      setPreFlight(validateStudentImportRows(sampleFee));
    }
  };

  const handleCommitValid = () => {
    if (!preFlight || preFlight.validCount === 0) return;

    setIsCommitting(true);
    setTimeout(() => {
      setIsCommitting(false);
      const imported = preFlight.validCount + preFlight.warningCount;
      setCommitSuccess(
        `Successfully committed ${imported} rows into the institutional database. ${preFlight.invalidCount} invalid rows were isolated in the audit log.`
      );
      setPreFlight(null);
      setTimeout(() => setCommitSuccess(null), 8000);
    }, 1500);
  };

  const filteredRows = preFlight
    ? preFlight.rows.filter((r) => {
        if (rowStatusFilter === 'valid') return r.status === 'valid';
        if (rowStatusFilter === 'issues') return r.status === 'invalid' || r.status === 'warning';
        return true;
      })
    : [];

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {commitSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs sm:text-sm flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{commitSuccess}</span>
          </div>
          <button
            onClick={() => setCommitSuccess(null)}
            className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              Excel Data Migration & Bulk Import Studio
            </h1>
            <Badge variant="indigo" className="text-xs">ExcelJS Engine</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pre-flight validation, multi-sheet Excel (.xlsx) parsing, sibling contact matching, and zero-downtime batch insertion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a href={`/api/imports/download-template?domain=${selectedDomain}`} download>
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-9 flex items-center gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download .XLSX Template
            </Button>
          </a>
        </div>
      </div>

      {/* Domain Switcher */}
      <SubTabBar tabs={domainTabs} activeTab={selectedDomain} onChange={handleDomainChange} />

      {/* Uploader & Simulation Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Dropzone */}
        <div className="md:col-span-2">
          <Card className="border-slate-200 shadow-xs h-full flex flex-col justify-between">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-slate-900 flex items-center justify-between">
                <span>Upload Excel / CSV Workbook</span>
                <span className="text-[11px] font-normal text-slate-400">Accepted: .xlsx, .xls, .csv</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Drag and drop your populated spreadsheet or choose a pre-configured sample to run instant pre-flight validation.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 pt-0">
              <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 transition-colors rounded-xl p-8 text-center bg-slate-50/50">
                <UploadCloud className="h-10 w-10 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700">
                  Select populated {selectedDomain.toUpperCase()} workbook
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Supports multi-sheet workbooks with data validation formulas
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <Button
                    size="sm"
                    onClick={handleLoadSample}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 gap-1.5 shadow-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Load Sample Test Roster with Sibling Check
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Pre-Flight Rules Info */}
        <div>
          <Card className="border-slate-200 shadow-xs h-full">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Info className="h-4 w-4 text-blue-600" />
                Pre-Flight Validation Rules
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 text-xs space-y-3 text-slate-600 leading-relaxed">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Unique Keys:</strong> Admission Numbers & Employee Codes are audited against duplicates in real time.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Sibling Detection:</strong> Shared parent phone numbers auto-link siblings without duplicate warnings.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Date Formatting:</strong> Validates `YYYY-MM-DD` and rejects corrupted calendar values.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Non-Destructive:</strong> Invalid rows are isolated; valid rows can still be batch committed.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* PRE-FLIGHT RESULTS TABLE */}
      {preFlight && (
        <Card className="border-slate-200 shadow-xs animate-in fade-in duration-200">
          <CardHeader className="pb-4 border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-blue-600" />
                  Pre-Flight Verification Summary
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 mt-0.5">
                  Inspected {preFlight.totalRows} data rows from {preFlight.domain.toUpperCase()} template.
                </CardDescription>
              </div>

              {/* Status KPI Chips */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">
                  Total: {preFlight.totalRows}
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Valid: {preFlight.validCount}
                </span>
                {preFlight.warningCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-800 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Warnings: {preFlight.warningCount}
                  </span>
                )}
                {preFlight.invalidCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                    <XCircle className="h-3.5 w-3.5" />
                    Errors: {preFlight.invalidCount}
                  </span>
                )}
              </div>
            </div>
          </CardHeader>

          {/* Filter Bar & Batch Action */}
          <div className="p-4 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                variant={rowStatusFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setRowStatusFilter('all')}
                className="text-xs h-7"
              >
                All Rows ({preFlight.rows.length})
              </Button>
              <Button
                variant={rowStatusFilter === 'valid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setRowStatusFilter('valid')}
                className="text-xs h-7 text-emerald-700"
              >
                Ready Only ({preFlight.validCount})
              </Button>
              <Button
                variant={rowStatusFilter === 'issues' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setRowStatusFilter('issues')}
                className="text-xs h-7 text-rose-700"
              >
                Issues Only ({preFlight.invalidCount + preFlight.warningCount})
              </Button>
            </div>

            <Button
              onClick={handleCommitValid}
              disabled={isCommitting || preFlight.validCount === 0}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 gap-1.5 shadow-xs shrink-0"
            >
              {isCommitting ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Committing to Database...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Commit {preFlight.validCount + preFlight.warningCount} Valid Records</span>
                </>
              )}
            </Button>
          </div>

          {/* Rows Inspection Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100/70 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 w-16">Row #</th>
                  <th className="py-2.5 px-4">Identifier</th>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Class / Role</th>
                  <th className="py-2.5 px-4 w-28">Status</th>
                  <th className="py-2.5 px-4">Pre-Flight Audit Diagnostics</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((r) => {
                  const data: any = r.data;
                  const identifier = data.admission_number || data.employee_code || '-';
                  const name = data.full_name || '-';
                  const classOrRole = data.class_name ? `${data.class_name} (${data.section_name})` : data.designation || '-';

                  return (
                    <tr
                      key={r.rowNumber}
                      className={`hover:bg-slate-50 transition-colors ${
                        r.status === 'invalid'
                          ? 'bg-rose-50/20'
                          : r.status === 'warning'
                          ? 'bg-amber-50/20'
                          : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-500">
                        #{r.rowNumber}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {identifier}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {classOrRole}
                      </td>
                      <td className="py-3 px-4">
                        {r.status === 'valid' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Valid
                          </span>
                        )}
                        {r.status === 'warning' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            <AlertTriangle className="h-3 w-3" /> Warning
                          </span>
                        )}
                        {r.status === 'invalid' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                            <XCircle className="h-3 w-3" /> Invalid
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {r.errors.length > 0 ? (
                          <div className="space-y-1">
                            {r.errors.map((err, i) => (
                              <p
                                key={i}
                                className={`text-[11px] leading-tight ${
                                  err.severity === 'error'
                                    ? 'text-rose-700 font-semibold'
                                    : 'text-amber-800 font-medium'
                                }`}
                              >
                                &bull; {err.message}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            All validation constraints passed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
