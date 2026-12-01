'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CalendarDays,
  Filter,
  UserCheck,
  UserX,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { markClassAttendanceAction } from '@/modules/attendance/actions';
import type {
  ClassGrade,
  Section,
  StudentAttendance,
  StudentEnrollment,
} from '@/lib/database/types';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'excused';

interface SectionOption {
  id: string;
  label: string;
}

interface AdminAttendanceRegisterProps {
  enrollments: StudentEnrollment[];
  initialAttendance: StudentAttendance[];
  classes: ClassGrade[];
  sections: Section[];
  selectedSectionId: string;
  selectedDate: string;
}

export function AdminAttendanceRegister({
  enrollments,
  initialAttendance,
  classes,
  sections,
  selectedSectionId,
  selectedDate,
}: AdminAttendanceRegisterProps) {
  const router = useRouter();

  const sectionOptions: SectionOption[] = useMemo(() => {
    return sections.map((sec) => {
      const cls = classes.find((c) => c.id === sec.class_id);
      return {
        id: sec.id,
        label: `${cls?.name || 'Class'} - Section ${sec.name}`,
      };
    });
  }, [classes, sections]);

  const currentSectionLabel =
    sectionOptions.find((s) => s.id === selectedSectionId)?.label || 'All Sections';

  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() => {
    const initial: Record<string, AttendanceStatus> = {};
    enrollments.forEach((enr) => {
      const match = initialAttendance.find((a) => a.enrollment_id === enr.id);
      initial[enr.id] = (match?.status as AttendanceStatus) || 'present';
    });
    return initial;
  });

  const [remarks, setRemarks] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    enrollments.forEach((enr) => {
      const match = initialAttendance.find((a) => a.enrollment_id === enr.id);
      initial[enr.id] = match?.remarks || '';
    });
    return initial;
  });

  const [saving, setSaving] = useState(false);

  const presentCount = enrollments.filter((e) => {
    const s = statuses[e.id] || 'present';
    return s === 'present' || s === 'late';
  }).length;
  const absentCount = enrollments.filter((e) => (statuses[e.id] || 'present') === 'absent').length;
  const rate = enrollments.length > 0 ? Math.round((presentCount / enrollments.length) * 100) : 0;

  const handleFilterChange = (nextSectionId: string, nextDate: string) => {
    const params = new URLSearchParams();
    params.set('sectionId', nextSectionId);
    params.set('date', nextDate);
    router.push(`/portal/admin/attendance?${params.toString()}`);
  };

  const handleBulkStatus = (targetStatus: AttendanceStatus) => {
    const updated: Record<string, AttendanceStatus> = {};
    enrollments.forEach((enr) => {
      updated[enr.id] = targetStatus;
    });
    setStatuses(updated);
    toast.info(`Marked all ${enrollments.length} students as ${targetStatus.toUpperCase()}`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enrollments.length === 0) return;

    setSaving(true);
    try {
      const records = enrollments.map((enr) => ({
        enrollmentId: enr.id,
        status: statuses[enr.id] || 'present',
        remarks: remarks[enr.id] || '',
      }));

      const res = await markClassAttendanceAction({
        attendanceDate: selectedDate,
        records,
      });

      const absentees = records.filter((r) => r.status === 'absent').length;
      toast.success(
        `Saved attendance for ${res.count} student(s) in ${currentSectionLabel}.${
          absentees > 0 ? ` Queued ${absentees} parent absentee SMS notification(s).` : ''
        }`
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-medium text-slate-500">Total Enrolled</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{enrollments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-medium text-slate-500">Present / On-Time</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{presentCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-medium text-slate-500">Absent</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">{absentCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-medium text-slate-500">Live Attendance Rate</div>
            <div className="text-2xl font-bold text-blue-600 mt-1">{rate}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Register Table Card */}
      <Card>
        <CardHeader className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-500" />
            <CardTitle className="text-sm font-semibold">
              Daily Attendance Register &mdash; {currentSectionLabel}
            </CardTitle>
            <Badge variant="outline" className="font-mono text-[10px] gap-1">
              <CalendarDays className="h-3 w-3" />
              {selectedDate}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSectionId}
              onChange={(e) => handleFilterChange(e.target.value, selectedDate)}
              className="h-8 px-2.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 font-medium"
            >
              <option value="all">All Class Sections</option>
              {sectionOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => handleFilterChange(selectedSectionId, e.target.value)}
              className="h-8 px-2.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 font-mono"
            />

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleBulkStatus('present')}
              className="h-8 text-xs gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" />
              All Present
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleBulkStatus('absent')}
              className="h-8 text-xs gap-1 text-rose-700 border-rose-200 hover:bg-rose-50 cursor-pointer"
            >
              <UserX className="h-3.5 w-3.5" />
              All Absent
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <form onSubmit={(e) => void handleSave(e)}>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3">Roll No</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Class &amp; Sec</th>
                    <th className="py-2.5 px-3">Admission No</th>
                    <th className="py-2.5 px-3">Status Today</th>
                    <th className="py-2.5 px-3">Remarks / Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                        No students enrolled in this section yet.
                      </td>
                    </tr>
                  ) : (
                    enrollments.map((enr) => {
                      const statusVal = statuses[enr.id] || 'present';
                      return (
                        <tr key={enr.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3 font-mono font-bold text-slate-700">
                            #{enr.roll_number || 'N/A'}
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-900">
                            {enr.student?.full_name}
                          </td>
                          <td className="py-3 px-3 text-slate-600">
                            {enr.class_name} - {enr.section_name}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-500">
                            {enr.student?.admission_number}
                          </td>
                          <td className="py-3 px-3">
                            <select
                              value={statusVal}
                              onChange={(e) =>
                                setStatuses((prev) => ({
                                  ...prev,
                                  [enr.id]: e.target.value as AttendanceStatus,
                                }))
                              }
                              className={`text-xs h-8 px-2 border rounded-md font-semibold ${
                                statusVal === 'present'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : statusVal === 'absent'
                                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                              }`}
                            >
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                              <option value="late">Late Arrival</option>
                              <option value="half_day">Half Day</option>
                              <option value="excused">Excused Leave</option>
                            </select>
                          </td>
                          <td className="py-3 px-3">
                            <input
                              type="text"
                              value={remarks[enr.id] || ''}
                              onChange={(e) =>
                                setRemarks((prev) => ({ ...prev, [enr.id]: e.target.value }))
                              }
                              placeholder="Optional note (e.g. sick leave)"
                              className="w-full text-xs px-2 py-1 border border-slate-200 rounded-md bg-white"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Changes persist directly to daily muster roll and queue SMS alerts for absentees.
              </span>
              <Button
                type="submit"
                size="sm"
                disabled={saving || enrollments.length === 0}
                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                {saving ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>{saving ? 'Saving...' : 'Save Attendance & Trigger Alerts'}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
