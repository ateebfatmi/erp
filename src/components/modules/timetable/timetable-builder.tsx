'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TimetableSlot } from '@/lib/database/types';
import { checkTimetableConflict } from '@/modules/timetable/conflict-checker';
import { useEscapeKey } from '@/lib/hooks/use-escape-key';
import { saveTimetableSlotAction } from '@/modules/timetable/actions';
import {
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  Plus,
  AlertTriangle,
  CheckCircle2,
  X,
  LayoutGrid,
  Printer,
} from 'lucide-react';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

interface SectionOption {
  id: string;
  label: string;
}

export function TimetableBuilder({
  initialSlots,
  teachers,
  subjects,
  sections = [
    { id: 'sec-10-a', label: 'Class 10 - Section A' },
    { id: 'sec-10-b', label: 'Class 10 - Section B' },
    { id: 'sec-9-a', label: 'Class 9 - Section A' },
  ],
  tenantId = 'tenant-dpga-delhi',
}: {
  initialSlots: TimetableSlot[];
  teachers: string[];
  subjects: string[];
  sections?: SectionOption[];
  tenantId?: string;
}) {
  const [selectedSectionId, setSelectedSectionId] = useState(sections[0]?.id || 'sec-10-a');
  const [viewMode, setViewMode] = useState<'day' | 'matrix'>('matrix');
  const [selectedDay, setSelectedDay] = useState<(typeof DAYS)[number]>('monday');
  const [slots, setSlots] = useState<TimetableSlot[]>(initialSlots);
  const [isModalOpen, setIsModalOpen] = useState(false);
  useEscapeKey(isModalOpen, () => setIsModalOpen(false));
  const [saving, setSaving] = useState(false);

  // Form state
  const [periodNumber, setPeriodNumber] = useState(4);
  const [subjectName, setSubjectName] = useState(subjects[0] || 'Mathematics Standard');
  const [teacherName, setTeacherName] = useState(teachers[0] || 'Mrs. Sunita Deshmukh');
  const [roomNumber, setRoomNumber] = useState('Room 302');

  const activeSectionLabel =
    sections.find((s) => s.id === selectedSectionId)?.label || 'Class 10 - Section A';
  const sectionSlots = slots.filter((s) => s.section_id === selectedSectionId);

  // Realtime conflict check across all sections
  const conflict = checkTimetableConflict(slots, {
    sectionId: selectedSectionId,
    dayOfWeek: selectedDay,
    periodNumber,
    teacherName,
    roomNumber,
  });

  const handleOpenCellModal = (day: (typeof DAYS)[number], period: number) => {
    setSelectedDay(day);
    setPeriodNumber(period);
    const existing = sectionSlots.find((s) => s.day_of_week === day && s.period_number === period);
    if (existing) {
      setSubjectName(existing.subject_name);
      setTeacherName(existing.teacher_name);
      setRoomNumber(existing.room_number);
    }
    setIsModalOpen(true);
  };

  const handleAddSlot = async () => {
    if (conflict.hasConflict || saving) return;

    setSaving(true);
    try {
      const res = await saveTimetableSlotAction({
        sectionId: selectedSectionId,
        dayOfWeek: selectedDay,
        periodNumber,
        subjectName,
        teacherName,
        roomNumber,
      });

      const persistedSlot: TimetableSlot = res?.slot || {
        id: `slot-${Date.now()}`,
        tenant_id: tenantId,
        academic_session_id: 'session-2025-2026',
        section_id: selectedSectionId,
        period_number: periodNumber,
        period_name: `Period ${periodNumber}`,
        start_time: `${String(7 + periodNumber).padStart(2, '0')}:00`,
        end_time: `${String(7 + periodNumber).padStart(2, '0')}:45`,
        day_of_week: selectedDay,
        subject_name: subjectName,
        teacher_name: teacherName,
        room_number: roomNumber,
      };

      setSlots((prev) => [
        ...prev.filter(
          (s) =>
            !(
              s.section_id === selectedSectionId &&
              s.day_of_week === selectedDay &&
              s.period_number === periodNumber
            )
        ),
        persistedSlot,
      ]);
      setIsModalOpen(false);
      toast.success(
        `Saved ${subjectName} for ${activeSectionLabel} (${selectedDay.toUpperCase()} Period ${periodNumber})`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save timetable slot.');
    } finally {
      setSaving(false);
    }
  };

  const currentDaySlots = sectionSlots
    .filter((s) => s.day_of_week === selectedDay)
    .sort((a, b) => a.period_number - b.period_number);

  return (
    <div className="space-y-6">
      {/* Controls & Day Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs no-print">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Select Timetable Section"
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
          >
            {sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.label}
              </option>
            ))}
          </select>
          <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1 cursor-pointer ${
                viewMode === 'matrix' ? 'bg-white shadow-2xs text-blue-700' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Weekly Matrix
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1 cursor-pointer ${
                viewMode === 'day' ? 'bg-white shadow-2xs text-blue-700' : 'text-slate-600'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Day Cards
            </button>
          </div>

          {viewMode === 'day' && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    selectedDay === day
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => window.print()}
            className="gap-1.5 text-xs cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Timetable
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" /> Allocate Period
          </Button>
        </div>
      </div>

      {/* VIEW 1: WEEKLY MATRIX GRID */}
      {viewMode === 'matrix' ? (
        <Card className="printable-document">
          <CardHeader className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-blue-600" />
              Master Weekly Timetable Matrix &mdash; {activeSectionLabel}
            </CardTitle>
            <Badge variant="outline" className="text-xs">
              {sectionSlots.length} Section Slots ({slots.length} Campus Total)
            </Badge>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3 font-bold uppercase text-[10px] w-24 border-r border-slate-200">
                    Day / Period
                  </th>
                  {PERIODS.map((p) => (
                    <th key={p} className="py-2.5 px-2.5 text-center font-bold border-r border-slate-100 min-w-[125px]">
                      <div>Period {p}</div>
                      <div className="text-[10px] font-normal text-slate-400 font-mono">
                        {7 + p}:00-{7 + p}:45
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {DAYS.map((day) => (
                  <tr key={day} className="hover:bg-slate-50/40">
                    <td className="py-3 px-3 font-bold capitalize text-slate-800 bg-slate-50/60 border-r border-slate-200">
                      {day}
                    </td>
                    {PERIODS.map((p) => {
                      const slot = sectionSlots.find((s) => s.day_of_week === day && s.period_number === p);
                      return (
                        <td key={p} className="p-1.5 border-r border-slate-100 align-top">
                          {slot ? (
                            <button
                              type="button"
                              onClick={() => handleOpenCellModal(day, p)}
                              className="w-full text-left p-2 rounded-lg bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200/80 transition-colors cursor-pointer space-y-0.5"
                            >
                              <div className="font-bold text-[11px] text-blue-950 truncate">
                                {slot.subject_name}
                              </div>
                              <div className="text-[10px] text-slate-600 truncate">
                                {slot.teacher_name}
                              </div>
                              <div className="text-[9px] font-mono text-blue-700">
                                {slot.room_number}
                              </div>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenCellModal(day, p)}
                              className="w-full h-14 rounded-lg border border-dashed border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 text-[10px] text-slate-400 hover:text-blue-600 flex items-center justify-center transition-colors cursor-pointer no-print"
                            >
                              + Assign
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : (
        /* VIEW 2: SINGLE DAY CARDS */
        <Card className="printable-document">
          <CardHeader className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold capitalize flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              {selectedDay} Schedule &mdash; Class 10 (Section A)
            </CardTitle>
            <Badge variant="outline" className="text-xs">
              {currentDaySlots.length} Periods Configured
            </Badge>
          </CardHeader>
          <CardContent className="p-4">
            {currentDaySlots.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No periods scheduled for {selectedDay}. Click &ldquo;Allocate Period&rdquo; to add subjects and faculty.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {currentDaySlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-xs transition-all space-y-2 relative"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="default" className="text-[10px] font-bold">
                        {slot.period_name}
                      </Badge>
                      <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {slot.start_time} - {slot.end_time}
                      </span>
                    </div>

                    <div className="font-bold text-sm text-slate-900 truncate">
                      {slot.subject_name}
                    </div>

                    <div className="text-xs text-slate-600 flex items-center gap-1.5 pt-1 border-t border-slate-100">
                      <UserCheck className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                      <span className="truncate">{slot.teacher_name}</span>
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                      <span>{slot.room_number}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Allocate Period Modal with Real-time Conflict Validation */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <Card className="max-w-md w-full max-h-[90vh] overflow-y-auto bg-white shadow-xl border-slate-200">
            <CardHeader className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-bold">Allocate Period Slot</CardTitle>
                <p className="text-xs text-slate-500 capitalize">
                  {selectedDay} &bull; {activeSectionLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Day</label>
                  <select
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value as (typeof DAYS)[number])}
                    className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white capitalize"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Period Number</label>
                  <select
                    value={periodNumber}
                    onChange={(e) => setPeriodNumber(Number(e.target.value))}
                    className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white"
                  >
                    {PERIODS.map((p) => (
                      <option key={p} value={p}>
                        Period {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
                <select
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white"
                >
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Teacher</label>
                <select
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white"
                >
                  {teachers.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Classroom / Lab</label>
                <Input
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  className="text-xs"
                />
              </div>

              {conflict.hasConflict ? (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{conflict.message}</span>
                </div>
              ) : (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Teacher and room are available with zero timetable clashes!
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)} className="text-xs">
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={conflict.hasConflict || saving}
                  onClick={handleAddSlot}
                  className="text-xs bg-blue-600 hover:bg-blue-700 gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Slot Allocation'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
