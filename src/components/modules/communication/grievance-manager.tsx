'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  LifeBuoy,
  Clock,
  PlusCircle,
  Send,
  ShieldAlert,
  Search,
  Download,
  Printer,
} from 'lucide-react';
import {
  GrievanceTicket,
  GrievanceCategory,
  GrievancePriority,
  GrievanceStatus,
  INITIAL_GRIEVANCE_TICKETS,
  calculateSlaRemainingHours,
  filterGrievanceTickets,
} from '@/modules/communication/grievance';
import {
  createGrievanceTicketAction,
  replyGrievanceTicketAction,
  escalateGrievanceTicketAction,
  resolveGrievanceTicketAction,
} from '@/modules/communication/actions';

interface Props {
  role?: 'parent' | 'admin';
  studentName?: string;
  guardianName?: string;
  initialTickets?: GrievanceTicket[];
}

export function GrievanceManager({
  role = 'parent',
  studentName = 'Aarav Mehta',
  guardianName = 'Sanjay Mehta',
  initialTickets,
}: Props) {
  const [tickets, setTickets] = useState<GrievanceTicket[]>(
    initialTickets && initialTickets.length > 0 ? initialTickets : INITIAL_GRIEVANCE_TICKETS
  );
  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    (initialTickets && initialTickets[0]?.id) || INITIAL_GRIEVANCE_TICKETS[0].id
  );
  const [activeTab, setActiveTab] = useState<'tickets' | 'newTicket'>('tickets');
  const [statusFilter, setStatusFilter] = useState<'ALL' | GrievanceStatus>('ALL');
  const [ticketSearch, setTicketSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [, startTransition] = useTransition();

  // New Ticket State
  const [newCategory, setNewCategory] = useState<GrievanceCategory>('TRANSPORT_ROUTE');
  const [newPriority, setNewPriority] = useState<GrievancePriority>('HIGH');
  const [newSubject, setNewSubject] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const filteredTickets = useMemo(
    () => filterGrievanceTickets(tickets, 'ALL', statusFilter, ticketSearch),
    [tickets, statusFilter, ticketSearch]
  );

  const selectedTicket =
    filteredTickets.find((t) => t.id === selectedTicketId) ||
    filteredTickets[0] ||
    tickets[0];
  const slaInfo = calculateSlaRemainingHours(
    selectedTicket.slaDeadline,
    selectedTicket.createdAt
  );

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject || !newDescription) return;

    startTransition(async () => {
      const res = await createGrievanceTicketAction({
        studentId: 'enr-aarav',
        studentName,
        parentName: guardianName,
        category: newCategory,
        priority: newPriority,
        subject: newSubject,
        description: newDescription,
      });
      if (!res.success || !res.ticket) {
        toast.error(res.error || 'Unable to log grievance ticket.');
        return;
      }

      const newTicket = res.ticket;
      setTickets((prev) => [newTicket, ...prev]);
      setSelectedTicketId(newTicket.id);
      setNewSubject('');
      setNewDescription('');
      setActiveTab('tickets');
      toast.success(`Grievance ${newTicket.ticketNo} logged and synced to Helpdesk.`);
    });
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;

    const targetTicketId = selectedTicket.id;
    const text = replyText;
    startTransition(async () => {
      const res = await replyGrievanceTicketAction({
        ticketId: targetTicketId,
        role,
        senderName: role === 'admin' ? 'Redressal Officer' : `Parent (${guardianName})`,
        messageText: text,
      });
      if (!res.success || !res.ticket) {
        toast.error(res.error || 'Unable to post reply.');
        return;
      }
      setTickets((prev) => prev.map((t) => (t.id === targetTicketId ? res.ticket! : t)));
      setReplyText('');
      toast.success('Reply posted to ticket audit thread.');
    });
  };

  const handleEscalate = () => {
    if (!selectedTicket) return;
    const targetTicketId = selectedTicket.id;
    startTransition(async () => {
      const res = await escalateGrievanceTicketAction(targetTicketId);
      if (!res.success || !res.ticket) {
        toast.error(res.error || 'Unable to escalate ticket.');
        return;
      }
      setTickets((prev) => prev.map((t) => (t.id === targetTicketId ? res.ticket! : t)));
      toast.success(`Ticket ${res.ticket.ticketNo} escalated to Principal's docket.`);
    });
  };

  const handleResolve = () => {
    if (!selectedTicket || !resolutionText) return;
    const targetTicketId = selectedTicket.id;
    const notes = resolutionText;
    startTransition(async () => {
      const res = await resolveGrievanceTicketAction({
        ticketId: targetTicketId,
        resolutionNotes: notes,
      });
      if (!res.success || !res.ticket) {
        toast.error(res.error || 'Unable to resolve ticket.');
        return;
      }
      setTickets((prev) => prev.map((t) => (t.id === targetTicketId ? res.ticket! : t)));
      setResolutionText('');
      toast.success(`Ticket ${res.ticket.ticketNo} marked RESOLVED with audit closure.`);
    });
  };

  const handleExportCsv = () => {
    const csvCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const headers = [
      'Ticket No',
      'Student',
      'Parent',
      'Category',
      'Priority',
      'Status',
      'Assigned Officer',
      'Created At',
      'SLA Deadline',
      'Subject',
    ];
    const rows = filteredTickets.map((t) =>
      [
        t.ticketNo,
        t.studentName,
        t.parentName,
        t.category,
        t.priority,
        t.status,
        t.assignedOfficer,
        t.createdAt,
        t.slaDeadline,
        t.subject,
      ]
        .map(csvCell)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grievance-sla-register-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredTickets.length} grievance ticket(s) to CSV.`);
  };

  const handlePrintTicket = () => {
    if (!selectedTicket) return;
    toast.info(`Preparing SLA dossier print view for ${selectedTicket.ticketNo}...`);
    window.print();
  };

  return (
    <div className="space-y-6">

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant={activeTab === 'tickets' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('tickets')}
            className="text-xs h-8 flex items-center gap-1.5"
          >
            <LifeBuoy className="h-3.5 w-3.5" />
            Active Tickets ({tickets.length})
          </Button>

          {role === 'parent' && (
            <Button
              variant={activeTab === 'newTicket' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('newTicket')}
              className="text-xs h-8 flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Raise Grievance / Inquiry
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="text-xs h-8 flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrintTicket}
            className="text-xs h-8 flex items-center gap-1.5"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Dossier
          </Button>
          <Badge variant="outline" className="text-xs">
            CBSE Mandatory 48-Hour SLA Protocol
          </Badge>
        </div>
      </div>

      {/* TAB 1: TICKETS LIST & CONVERSATION PANE */}
      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Ticket List Column */}
          <div className="space-y-3 lg:col-span-1">
            <div className="space-y-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <Input
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  aria-label="Search grievance tickets"
                  placeholder="Search ticket no., student, subject..."
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | GrievanceStatus)}
                className="w-full h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="ALL">All Statuses ({tickets.length})</option>
                <option value="OPEN">Open</option>
                <option value="IN_INVESTIGATION">In Investigation</option>
                <option value="ESCALATED_TO_PRINCIPAL">Escalated to Principal</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>

            {filteredTickets.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl bg-white space-y-2">
                <p>No grievance tickets match this filter.</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setStatusFilter('ALL')}
                  className="text-xs"
                >
                  Show All Tickets
                </Button>
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = t.id === selectedTicket.id;

              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedTicketId(t.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/40 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-slate-800">{t.ticketNo}</span>
                    <Badge
                      className={`text-[9px] ${
                        t.status === 'RESOLVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : t.status === 'ESCALATED_TO_PRINCIPAL'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {t.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-900 leading-snug line-clamp-2">
                    {t.subject}
                  </h4>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
                    <span>{t.category.replace('_', ' ')}</span>
                    <span className="font-mono">{t.createdAt.split(' ')[0]}</span>
                  </div>
                </div>
              );
            })
            )}
          </div>

          {/* Ticket Detail & Thread Column */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="pb-3 border-b border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant="outline" className="font-mono text-xs">
                        {selectedTicket.ticketNo}
                      </Badge>
                      <Badge className="bg-blue-100 text-blue-800 text-[10px]">
                        {selectedTicket.category.replace('_', ' ')}
                      </Badge>
                      <Badge
                        className={`text-[10px] ${
                          selectedTicket.priority === 'HIGH' || selectedTicket.priority === 'URGENT'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        Priority: {selectedTicket.priority}
                      </Badge>
                    </div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      {selectedTicket.subject}
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 mt-0.5">
                      Student: <strong>{selectedTicket.studentName}</strong> • Raised by: {selectedTicket.parentName} ({selectedTicket.parentPhone})
                    </CardDescription>
                  </div>

                  {/* SLA Countdown Timer */}
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-right shrink-0">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Statutory SLA Deadline
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-900 flex items-center gap-1 justify-end mt-0.5">
                      <Clock className="h-3 w-3 text-blue-600" />
                      {slaInfo.isBreached ? (
                        <span className="text-rose-600">SLA Breached</span>
                      ) : (
                        <span>{slaInfo.hoursRemaining} Hours Remaining</span>
                      )}
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-4 text-xs">
                {/* Audit Message Thread */}
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {selectedTicket.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl border ${
                        m.senderRole === 'PARENT'
                          ? 'bg-slate-50 border-slate-200 mr-8'
                          : m.senderRole === 'PRINCIPAL'
                          ? 'bg-rose-50 border-rose-200 ml-8'
                          : 'bg-blue-50/70 border-blue-200 ml-8'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-bold text-slate-900">{m.senderName}</span>
                        <span className="text-slate-500 font-mono text-[10px]">{m.timestamp}</span>
                      </div>
                      <p className="text-slate-800 whitespace-pre-line leading-relaxed">
                        {m.messageText}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Reply Composer */}
                {selectedTicket.status !== 'RESOLVED' && (
                  <form onSubmit={handleSendReply} className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        placeholder="Type response or inquiry update..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        className="text-xs h-9"
                      />
                      <Button type="submit" size="sm" className="h-9 text-xs bg-blue-600 hover:bg-blue-700 text-white shrink-0">
                        <Send className="h-3.5 w-3.5 mr-1" /> Send
                      </Button>
                    </div>
                  </form>
                )}

                {/* Admin Actions */}
                {role === 'admin' && selectedTicket.status !== 'RESOLVED' && (
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-3 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">Administrative Redressal Actions</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleEscalate}
                        className="text-xs h-7 text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        <ShieldAlert className="h-3 w-3 mr-1" />
                        Escalate to Principal
                      </Button>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        placeholder="Official resolution summary for parent..."
                        value={resolutionText}
                        onChange={(e) => setResolutionText(e.target.value)}
                        className="text-xs h-8"
                      />
                      <Button
                        size="sm"
                        onClick={handleResolve}
                        disabled={!resolutionText}
                        className="text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                      >
                        Resolve Ticket
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: RAISE NEW GRIEVANCE (PARENT) */}
      {activeTab === 'newTicket' && role === 'parent' && (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base text-slate-900 flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-blue-600" />
              Lodge Formal Parental Grievance / Inquiry
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              CBSE statutory compliance: All tickets logged are monitored under 48-hour SLA resolution timeframes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Grievance Category *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as GrievanceCategory)}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  >
                    <option value="TRANSPORT_ROUTE">Transport & Bus Route</option>
                    <option value="ACADEMIC_PROGRESS">Academics & Classroom Teaching</option>
                    <option value="ACCOUNTS_FEE">Fee Collections & Receipts</option>
                    <option value="HEALTH_SAFETY">Student Health, Hygiene & Safety</option>
                    <option value="FACILITY_CANTEEN">Hostel & Canteen Facilities</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Urgency Priority *
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as GrievancePriority)}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  >
                    <option value="NORMAL">Normal Priority (48-hr SLA)</option>
                    <option value="HIGH">High Priority (24-hr SLA)</option>
                    <option value="URGENT">Urgent Escalation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject / Summary *
                </label>
                <Input
                  required
                  placeholder="e.g. Inquiry regarding change in afternoon bus route timing"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="text-xs h-8"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detailed Grievance Description *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Provide complete facts, dates, route numbers, or teacher references..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab('tickets')}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  Submit Grievance Ticket
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
