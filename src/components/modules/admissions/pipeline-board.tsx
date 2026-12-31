'use client';

import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  UserCheck,
  CheckCircle2,
  ArrowRight,
  Phone,
  Download,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  AdmissionLead,
  calculateAdmissionsMetrics,
  transitionLeadStatus,
} from '@/modules/admissions/crm';
import { createStudentAction } from '@/modules/students/actions';
import {
  createAdmissionLeadAction,
  advanceAdmissionLeadAction,
} from '@/modules/admissions/actions';
import { formatCurrency } from '@/lib/utils';
import { useEscapeKey } from '@/lib/hooks/use-escape-key';

function mapTargetClassToIds(targetClass: string): { classId: string; sectionId: string } {
  const lower = targetClass.toLowerCase();
  if (lower.includes('9')) return { classId: 'class-9', sectionId: 'sec-9-a' };
  if (lower.includes('11')) return { classId: 'class-11', sectionId: 'sec-10-a' };
  if (lower.includes('12')) return { classId: 'class-12', sectionId: 'sec-10-a' };
  return { classId: 'class-10', sectionId: 'sec-10-a' };
}

const INITIAL_LEADS: AdmissionLead[] = [
  {
    id: 'lead-01',
    studentName: 'Vihaan Malhotra',
    targetClass: 'Class 9',
    parentName: 'Mr. Sanjay Malhotra',
    parentPhone: '+91 98111 88990',
    parentEmail: 'sanjay.m@gmail.com',
    status: 'approved',
    applicationDate: '2026-11-20',
    entranceScore: 92,
    admissionFee: 54500,
    verificationNotes: 'Class 8 report card & TC verified by admission panel',
  },
  {
    id: 'lead-02',
    studentName: 'Saanvi Sharma',
    targetClass: 'Class 11 (Science)',
    parentName: 'Dr. Neeraj Sharma',
    parentPhone: '+91 98222 77889',
    parentEmail: 'dr.neeraj@apollo.com',
    status: 'verified',
    applicationDate: '2026-11-22',
    entranceScore: 96,
    admissionFee: 58500,
    verificationNotes: 'Olympiad Gold Medalist; entrance aptitude score 96/100',
  },
  {
    id: 'lead-03',
    studentName: 'Kabir Sengupta',
    targetClass: 'Class 6',
    parentName: 'Mrs. Ananya Sengupta',
    parentPhone: '+91 98333 66778',
    parentEmail: 'ananya.s@tcs.com',
    status: 'applied',
    applicationDate: '2026-11-23',
    entranceScore: 84,
    admissionFee: 49500,
  },
];

const CLASS_ADMISSION_FEES: Record<string, number> = {
  'Class 1': 42000,
  'Class 6': 49500,
  'Class 9': 54500,
  'Class 11 (Science)': 58500,
  'Class 11 (Commerce)': 56500,
};

interface AdmissionsPipelineBoardProps {
  initialLeads?: AdmissionLead[];
}

export function AdmissionsPipelineBoard({
  initialLeads = INITIAL_LEADS,
}: AdmissionsPipelineBoardProps) {
  const [leads, setLeads] = useState<AdmissionLead[]>(initialLeads);
  const [stageFilter, setStageFilter] = useState<'all' | AdmissionLead['status']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  useEscapeKey(isNewModalOpen, () => setIsNewModalOpen(false));

  // New inquiry form fields
  const [studentName, setStudentName] = useState('');
  const [targetClass, setTargetClass] = useState('Class 6');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [entranceScore, setEntranceScore] = useState('85');
  const [notes, setNotes] = useState('');

  const metrics = calculateAdmissionsMetrics(leads);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      const stageOk = stageFilter === 'all' || l.status === stageFilter;
      const queryOk =
        !q ||
        l.studentName.toLowerCase().includes(q) ||
        l.parentName.toLowerCase().includes(q) ||
        l.targetClass.toLowerCase().includes(q);
      return stageOk && queryOk;
    });
  }, [leads, stageFilter, searchQuery]);

  const handleAdvanceStage = async (leadId: string) => {
    const target = leads.find((l) => l.id === leadId);
    if (!target) return;

    let nextStatus: AdmissionLead['status'] = target.status;
    if (target.status === 'applied') nextStatus = 'verified';
    else if (target.status === 'verified') nextStatus = 'approved';
    else if (target.status === 'approved') nextStatus = 'enrolled';

    const valid = transitionLeadStatus(target.status, nextStatus);
    if (!valid.isValid) return;

    if (nextStatus === 'enrolled') {
      setEnrollingId(leadId);
      try {
        const { classId, sectionId } = mapTargetClassToIds(target.targetClass);
        const fd = new FormData();
        const leadSerial = 2000 + leads.length + 1;
        fd.set('fullName', target.studentName);
        fd.set('admissionNumber', `DPGA/2026/${leadSerial}`);
        fd.set('dob', '2011-05-15');
        fd.set('gender', 'male');
        fd.set('classId', classId);
        fd.set('sectionId', sectionId);
        await createStudentAction(fd);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Failed to enroll student in SIS');
        setEnrollingId(null);
        return;
      } finally {
        setEnrollingId(null);
      }
    }

    const advRes = await advanceAdmissionLeadAction({
      leadId,
      nextStatus,
    });
    if (!advRes.success) {
      toast.error(advRes.error || 'Failed to advance applicant stage.');
      return;
    }

    if (nextStatus === 'enrolled') {
      toast.success(`Applicant ${target.studentName} enrolled in SIS & fee ledger created.`);
    } else {
      toast.success(`Applicant ${target.studentName} advanced to "${nextStatus.toUpperCase()}" stage.`);
    }

    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: nextStatus } : l)));
  };

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !parentName.trim() || !parentPhone.trim()) {
      toast.error('Student name, guardian name, and phone are mandatory.');
      return;
    }

    const res = await createAdmissionLeadAction({
      studentName: studentName.trim(),
      targetClass,
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      parentEmail: parentEmail.trim() || 'parent@example.com',
      entranceScore: Math.min(100, Math.max(0, Number(entranceScore) || 0)),
      admissionFee: CLASS_ADMISSION_FEES[targetClass] || 49500,
      verificationNotes: notes.trim() || 'Walk-in inquiry registered at Admissions Desk',
    });

    if (!res.success || !res.lead) {
      toast.error(res.error || 'Failed to register applicant.');
      return;
    }

    const newLead = res.lead;
    setLeads((prev) => [newLead, ...prev]);
    setIsNewModalOpen(false);
    setStudentName('');
    setParentName('');
    setParentPhone('');
    setParentEmail('');
    setNotes('');
    toast.success(`Registered new applicant: ${newLead.studentName} (${newLead.targetClass})`);
  };

  return (
    <div className="space-y-4">
      {/* Funnel Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Applicants</span>
          <span className="text-xl font-bold text-slate-900">{metrics.totalLeads} Leads</span>
          <span className="text-[10px] text-slate-500 block">Session 2026&ndash;2027</span>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Documents Verified</span>
          <span className="text-xl font-bold text-blue-600">{metrics.verifiedCount} Applicants</span>
          <span className="text-[10px] text-blue-600 block">Entrance Evaluated</span>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Principal Approved</span>
          <span className="text-xl font-bold text-emerald-700">{metrics.approvedCount} Offers</span>
          <span className="text-[10px] text-emerald-600 block">Letters Issued</span>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Pipeline Fee Revenue</span>
          <span className="text-xl font-bold text-indigo-700">{formatCurrency(metrics.projectedRevenue)}</span>
          <span className="text-[10px] text-slate-400 block">Projected Inflow</span>
        </div>
      </div>

      {/* Main Pipeline Table */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-blue-600" />
                Applicant Conversion Funnel &amp; Offer Issuance
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Review entrance assessment scores, verify credentials, and issue official admission offers
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setIsNewModalOpen(true)}
                className="h-8 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                New Walk-In Applicant
              </Button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['all', 'applied', 'verified', 'approved', 'enrolled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                    stageFilter === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search admission applicants"
                placeholder="Search applicant or parent..."
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-3">Applicant Name</th>
                  <th className="py-2.5 px-3">Target Standard</th>
                  <th className="py-2.5 px-3">Parent Details</th>
                  <th className="py-2.5 px-3">Entrance Score</th>
                  <th className="py-2.5 px-3">Pipeline Status</th>
                  <th className="py-2.5 px-3">Offer Letter</th>
                  <th className="py-2.5 px-3 text-right">Advance Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                      <p className="mb-2">No applicants match your current filter.</p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSearchQuery('')}
                        className="text-xs"
                      >
                        Clear Search
                      </Button>
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{lead.studentName}</div>
                        <div className="text-[10px] text-slate-400">Applied: {lead.applicationDate}</div>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">
                        {lead.targetClass}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{lead.parentName}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {lead.parentPhone}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <Badge variant="outline" className="font-bold text-blue-700 bg-blue-50 border-blue-200">
                          {lead.entranceScore}%
                        </Badge>
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={
                            lead.status === 'enrolled'
                              ? 'success'
                              : lead.status === 'approved'
                              ? 'default'
                              : lead.status === 'verified'
                              ? 'outline'
                              : 'warning'
                          }
                          className="capitalize text-[10px]"
                        >
                          {lead.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3">
                        <a
                          href={`/api/documents/admission-letter/${encodeURIComponent(lead.id)}?studentName=${encodeURIComponent(lead.studentName)}&parentName=${encodeURIComponent(lead.parentName)}&targetClass=${encodeURIComponent(lead.targetClass)}&totalFee=${encodeURIComponent(String(lead.admissionFee))}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] gap-1 text-slate-700 hover:text-blue-600 hover:border-blue-300 cursor-pointer">
                            <Download className="h-3 w-3 text-blue-600" /> Offer Letter PDF
                          </Button>
                        </a>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {lead.status !== 'enrolled' ? (
                          <Button
                            size="sm"
                            disabled={enrollingId === lead.id}
                            onClick={() => handleAdvanceStage(lead.id)}
                            className="h-7 px-2.5 text-[11px] gap-1 bg-slate-900 hover:bg-blue-600 text-white cursor-pointer"
                          >
                            {enrollingId === lead.id
                              ? 'Enrolling...'
                              : lead.status === 'applied'
                              ? 'Verify Docs'
                              : lead.status === 'verified'
                              ? 'Approve Offer'
                              : 'Complete Enrollment'}{' '}
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        ) : (
                          <span className="text-[11px] text-emerald-600 font-semibold flex items-center justify-end gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Enrolled in SIS
                          </span>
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

      {/* New Walk-In Applicant Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-md bg-white border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base font-bold text-slate-900">Register Admission Applicant</CardTitle>
              <button
                type="button"
                aria-label="Close registration dialog"
                onClick={() => setIsNewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <form onSubmit={handleAddLead}>
              <CardContent className="pt-4 space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Student Full Name *</label>
                  <Input
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Aarohi Deshpande"
                    className="text-xs h-8"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Target Class *</label>
                    <select
                      value={targetClass}
                      onChange={(e) => setTargetClass(e.target.value)}
                      className="w-full h-8 px-2 border border-slate-200 rounded-md bg-white text-xs"
                    >
                      {Object.keys(CLASS_ADMISSION_FEES).map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Aptitude Score (%)</label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={entranceScore}
                      onChange={(e) => setEntranceScore(e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
                    <Input
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="e.g. Mr. R. Deshpande"
                      className="text-xs h-8"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                    <Input
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="text-xs h-8"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <Input
                    type="email"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="guardian@email.com"
                    className="text-xs h-8"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Counselor Notes</label>
                  <Input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. CBSE transfer, Olympiad merit"
                    className="text-xs h-8"
                  />
                </div>
              </CardContent>
              <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50/50 rounded-b-xl">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsNewModalOpen(false)} className="text-xs h-8">
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="text-xs h-8 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">
                  Register Applicant
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
