import React from 'react';
import Link from 'next/link';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserPlus, Search, Download, CheckCircle2, CreditCard, FileCheck, Award, FileSpreadsheet, X, GraduationCap, Users } from 'lucide-react';
import { createStudentAction } from '@/modules/students/actions';
import { formatDate } from '@/lib/utils';
import { BulkImportModal } from '@/components/modules/students/bulk-import-modal';
import { UnifiedStudentsHub } from '@/components/modules/students/unified-students-hub';

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; classId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolvedParams = await searchParams;
  const classes = await repository.getClasses(auth.tenantId);
  const sections = await repository.getSections(auth.tenantId);
  const campuses = await repository.getCampuses(auth.tenantId);
  const enrollments = await repository.getEnrollments(auth.tenantId, {
    search: resolvedParams.search,
    classId: resolvedParams.classId,
  });
  const transferCertificates = await repository.getTransferCertificates(auth.tenantId);
  const behaviorRecords = await repository.getBehaviorRecords(auth.tenantId);
  const noDuesClearances = await repository.getNoDuesClearances(auth.tenantId);
  const cwsnProfiles = await repository.getCwsnProfiles(auth.tenantId);
  const resourceRoom = await repository.getResourceRoomState(auth.tenantId);

  const directoryContent = (
    <div className="space-y-6">
      {/* Directory Grid: Directory + Admission Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Directory Table (2 spans) */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="p-4 border-b border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <form method="GET" action="/portal/admin/students" className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      name="search"
                      placeholder="Search by name or admission no..."
                      defaultValue={resolvedParams.search || ''}
                      className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <select
                    name="classId"
                    defaultValue={resolvedParams.classId || ''}
                    className="h-8 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="">All Classes</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" size="sm" variant="secondary" className="h-8 text-xs cursor-pointer">
                    Filter
                  </Button>
                  {(resolvedParams.search || resolvedParams.classId) && (
                    <Link
                      href="/portal/admin/students"
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 px-2 py-1"
                    >
                      <X className="h-3.5 w-3.5" /> Clear
                    </Link>
                  )}
                </form>
                <div className="flex flex-wrap items-center gap-2">
                  <BulkImportModal
                    classId={classes[0]?.id || 'class-10'}
                    sectionId={sections[0]?.id || 'sec-10-a'}
                    campusId={campuses[0]?.id || 'campus-vk-01'}
                  />
                  <Link href="/portal/admin/imports">
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs text-blue-700 border-blue-200 bg-blue-50/40 hover:bg-blue-50 cursor-pointer">
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Excel Studio
                    </Button>
                  </Link>
                  <a href="/api/imports/template" download>
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs cursor-pointer">
                      <Download className="h-3.5 w-3.5" /> Template
                    </Button>
                  </a>
                  <a href="/api/reports/export?report=student-roster&format=xlsx" download>
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs text-emerald-700 border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 cursor-pointer">
                      <Download className="h-3.5 w-3.5" /> Roster XLSX
                    </Button>
                  </a>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Adm No</th>
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Class & Sec</th>
                      <th className="py-2.5 px-3">Roll No</th>
                      <th className="py-2.5 px-3">Gender</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrollments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                          No students matched your current search or class filter.
                        </td>
                      </tr>
                    ) : (
                      enrollments.map((enr) => (
                      <tr key={enr.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3 font-mono font-medium text-blue-600">
                          {enr.student?.admission_number}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">
                            {enr.student?.full_name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            DOB: {formatDate(enr.student?.dob || '')} &bull; Blood: {enr.student?.blood_group || 'N/A'}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">
                          {enr.class_name} - {enr.section_name}
                        </td>
                        <td className="py-3 px-3 font-mono">
                          #{enr.roll_number || 'N/A'}
                        </td>
                        <td className="py-3 px-3 capitalize text-slate-600">
                          {enr.student?.gender}
                        </td>
                        <td className="py-3 px-3">
                          <Badge variant="success">Active</Badge>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <a href={`/api/documents/id-card/${enr.id}`} target="_blank" rel="noopener noreferrer">
                              <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] gap-1 text-slate-700 hover:text-blue-600 hover:border-blue-300">
                                <CreditCard className="h-3 w-3 text-blue-600" /> ID Card
                              </Button>
                            </a>
                            <a href={`/api/documents/report-card/${enr.id}`} target="_blank" rel="noopener noreferrer">
                              <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] gap-1 text-slate-700 hover:text-indigo-600 hover:border-indigo-300">
                                <GraduationCap className="h-3 w-3 text-indigo-600" /> Report Card
                              </Button>
                            </a>
                            <a href={`/api/documents/transfer-certificate/${enr.id}`} target="_blank" rel="noopener noreferrer">
                              <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] gap-1 text-slate-700 hover:text-amber-600 hover:border-amber-300">
                                <FileCheck className="h-3 w-3 text-amber-600" /> TC
                              </Button>
                            </a>
                            <a href={`/api/documents/certificate/${enr.id}`} target="_blank" rel="noopener noreferrer">
                              <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] gap-1 text-slate-700 hover:text-purple-600 hover:border-purple-300">
                                <Award className="h-3 w-3 text-purple-600" /> Cert
                              </Button>
                            </a>
                            <Link href={`/portal/parent?childId=${encodeURIComponent(enr.id)}`}>
                              <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] gap-1 text-slate-700 hover:text-emerald-700 hover:border-emerald-300">
                                <Users className="h-3 w-3 text-emerald-600" /> Parent View
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Real Student Admission Form */}
        <div>
          <Card>
            <CardHeader className="border-b border-slate-200">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-blue-600" />
                Admit New Student
              </CardTitle>
              <p className="text-xs text-slate-500">
                Directly provisions student identity, enrollment, and fee ledger.
              </p>
            </CardHeader>
            <CardContent className="pt-4">
              <form
                action={async (formData) => {
                  'use server';
                  await createStudentAction(formData);
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <Input
                    name="fullName"
                    required
                    placeholder="e.g. Yashvardhan Singhania"
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                    Admission Number *
                    </label>
                    <Input
                      name="admissionNumber"
                      required
                      placeholder="DPGA/2026/1201"
                      className="text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Date of Birth *
                    </label>
                    <Input
                      name="dob"
                      type="date"
                      required
                      defaultValue="2012-05-18"
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Gender *
                    </label>
                    <select
                      name="gender"
                      required
                      className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white text-slate-900"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Campus *
                    </label>
                    <select
                      name="campusId"
                      required
                      className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white text-slate-900"
                    >
                      {campuses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Class Standard *
                    </label>
                    <select
                      name="classId"
                      required
                      className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white text-slate-900"
                    >
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Section *
                    </label>
                    <select
                      name="sectionId"
                      required
                      className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white text-slate-900"
                    >
                      {sections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          Section {sec.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <Button type="submit" size="sm" className="w-full gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Complete Admission</span>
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
    <UnifiedStudentsHub
      initialTab="directory"
      directoryContent={directoryContent}
      initialTransferCertificates={transferCertificates}
      initialBehaviorRecords={behaviorRecords}
      initialNoDuesClearances={noDuesClearances}
      initialCwsnProfiles={cwsnProfiles}
      initialResourceRoom={resourceRoom}
    />
  );
}
