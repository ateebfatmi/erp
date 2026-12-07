import React from 'react';
import { repository } from '@/lib/database/repository';
import { getVerifiedAuthContext } from '@/lib/auth/session';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CreditCard, CalendarCheck, BookOpen, Clock, AlertCircle, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';
import { ParentChildSwitcher } from '@/components/modules/parent/child-switcher';
import { resolveParentChildContext, withChildId } from '@/lib/portal/parent-context';
import { computeEnrollmentMarksSummary } from '@/modules/assessment/cbse-grading';

export default async function ParentDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const auth = await getVerifiedAuthContext();
  const resolved = await searchParams;
  const { child, childrenOptions } = await resolveParentChildContext(
    auth.tenantId,
    resolved.childId
  );
  const latestAttendanceDate = await repository.getLatestAttendanceDate(auth.tenantId);
  const [feeAllocations, examMarks, todayAttendance] = await Promise.all([
    child ? repository.getFeeAllocations(auth.tenantId, child.id) : Promise.resolve([]),
    child ? repository.getExamMarksByEnrollment(auth.tenantId, child.id) : Promise.resolve([]),
    repository.getAttendanceByDate(auth.tenantId, latestAttendanceDate),
  ]);
  const unpaidDues = feeAllocations.filter((a) => a.status === 'unpaid' || a.status === 'partially_paid');
  const totalDue = unpaidDues.reduce((acc, a) => acc + (a.due_amount - a.discount_amount - a.paid_amount), 0);

  const wardAttRecord = todayAttendance.find((a) => a.enrollment_id === child?.id);
  const attStatusLabel =
    wardAttRecord?.status === 'absent'
      ? 'Absent'
      : wardAttRecord?.status === 'late'
      ? 'Late Arrival'
      : 'Present';

  const { percentage: livePercentage, grade: liveGrade } = computeEnrollmentMarksSummary(examMarks);

  return (
    <div className="space-y-6">
      {/* Top Banner with Child Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Parent Guardian Portal
            </h1>
            <Badge variant="success">Verified Guardian Account</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Viewing records for child: <span className="font-bold text-slate-800">{child?.student?.full_name}</span> ({child?.student?.admission_number} &bull; {child?.class_name} - {child?.section_name})
          </p>
        </div>

        {/* Child Switcher */}
        <ParentChildSwitcher
          childrenOptions={childrenOptions}
          selectedChildId={child?.id || ''}
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Attendance Today */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Today Attendance Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold flex items-center gap-2 ${
                attStatusLabel === 'Absent'
                  ? 'text-rose-600'
                  : attStatusLabel === 'Late Arrival'
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
            >
              <CalendarCheck className="h-6 w-6" /> {attStatusLabel}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {wardAttRecord?.remarks
                ? `${wardAttRecord.remarks} • Logged ${latestAttendanceDate}`
                : `Marked for ${latestAttendanceDate} • 96.2% Annual Attendance`}
            </p>
          </CardContent>
        </Card>

        {/* Card 2: Fee Dues */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Outstanding Term Dues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">
              {formatCurrency(totalDue)}
            </div>
            <p className="text-[11px] text-amber-600 font-medium mt-1">
              {totalDue > 0 ? 'Quarter 4 Tuition Due: 15 Jan 2027' : 'All Term Dues Settled'}
            </p>
          </CardContent>
        </Card>

        {/* Card 3: Academic Standing */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Latest Mid-Term Grade
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600 flex items-center gap-2">
              <BookOpen className="h-6 w-6" /> Grade {liveGrade} ({livePercentage}%)
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {child?.class_name || 'Class 10'} {child?.section_name || 'A'} &bull; Roll #{child?.roll_number || '1'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Fee Alert Action & Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {totalDue > 0 ? (
            <Card className="border-amber-200 bg-amber-50/40">
              <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="font-bold text-amber-900 text-sm flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                    Quarter 4 Academic Tuition Invoice Pending
                  </span>
                  <p className="text-xs text-amber-800">
                    Amount of {formatCurrency(totalDue)} is payable by 15 Jan 2027. Instant online payment via UPI, Credit Card, or NetBanking.
                  </p>
                </div>
                <Link href={withChildId('/portal/parent/fees', child?.id)}>
                  <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5 shrink-0">
                    <CreditCard className="h-4 w-4" />
                    <span>Pay Dues Online</span>
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : null}

          {/* Child's Daily Periods */}
          <Card>
            <CardHeader className="p-4 border-b border-slate-200">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                Today Timetable Schedule for {child?.student?.full_name?.split(' ')[0] || 'Ward'}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100 text-xs">
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block">
                      Period 1 (08:00 - 08:45 AM): Mathematics Standard
                    </span>
                    <span className="text-slate-500">Teacher: Mrs. Sunita Deshmukh &bull; Room 302</span>
                  </div>
                  <Badge variant="success">Completed</Badge>
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block">
                      Period 2 (08:45 - 09:30 AM): Science & Physics Lab
                    </span>
                    <span className="text-slate-500">Teacher: Dr. Rajeshwar Sharma &bull; Physics Lab 1</span>
                  </div>
                  <Badge variant="success">Completed</Badge>
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block">
                      Period 3 (09:45 - 10:30 AM): English Communicative
                    </span>
                    <span className="text-slate-500">Teacher: Ms. Priya Menon &bull; Room 302</span>
                  </div>
                  <Badge variant="default">In Progress</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Portal Shortcuts */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Guardian Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href={withChildId('/portal/parent/homework', child?.id)} className="block">
                <Button variant="outline" size="sm" className="w-full justify-start text-xs gap-2">
                  <BookOpen className="h-4 w-4 text-amber-600" /> Ward Homework & Daily Tasks
                </Button>
              </Link>
              <Link href={withChildId('/portal/parent/certificates', child?.id)} className="block">
                <Button variant="outline" size="sm" className="w-full justify-start text-xs gap-2">
                  <ShieldCheck className="h-4 w-4 text-purple-600" /> Digital Certificates & Bonafide
                </Button>
              </Link>
              <Link href={withChildId('/portal/parent/fees', child?.id)} className="block">
                <Button variant="outline" size="sm" className="w-full justify-start text-xs gap-2">
                  <CreditCard className="h-4 w-4 text-emerald-600" /> View Invoices & Receipts
                </Button>
              </Link>
              <Link href={withChildId('/portal/parent/reports', child?.id)} className="block">
                <Button variant="outline" size="sm" className="w-full justify-start text-xs gap-2">
                  <BookOpen className="h-4 w-4 text-blue-600" /> Term Progress Report Card
                </Button>
              </Link>
              <Link href={withChildId('/portal/parent/attendance', child?.id)} className="block">
                <Button variant="outline" size="sm" className="w-full justify-start text-xs gap-2">
                  <CalendarCheck className="h-4 w-4 text-indigo-600" /> Full Attendance Log
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
