'use client';

import React, { useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  Send,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  Zap,
  Search,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SubTabBar, SubTabItem } from '@/components/ui/sub-tab-bar';
import {
  DispatchRecord,
  APPROVED_TEMPLATES,
  INITIAL_DISPATCH_LOGS,
  DispatchChannel,
} from '@/modules/communication/automated-dispatch';
import {
  sendManualDispatchAction,
  triggerAutomatedDispatchAction,
} from '@/modules/communication/actions';

export function UnifiedDispatchHub({
  initialLogs = INITIAL_DISPATCH_LOGS,
}: {
  initialLogs?: DispatchRecord[];
}) {
  const [activeTab, setActiveTab] = useState<string>('logs');
  const [logs, setLogs] = useState<DispatchRecord[]>(initialLogs);
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<'ALL' | 'SMS' | 'WHATSAPP'>('ALL');
  const [isSimulating, setIsSimulating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Manual Compose State
  const [composeChannel, setComposeChannel] = useState<DispatchChannel>('SMS');
  const [composePhone, setComposePhone] = useState('+91 98765 43210');
  const [composeRecipient, setComposeRecipient] = useState('Shri Rajesh Mehta');
  const [composeStudent, setComposeStudent] = useState('Aarav Mehta');
  const [composeMessage, setComposeMessage] = useState(
    'Dear Guardian, please be informed that CBSE Parent-Teacher Meeting (PTM) is scheduled for Saturday, 10:00 AM in Room 302.'
  );

  const tabs: SubTabItem[] = [
    { id: 'logs', label: 'Live Dispatch Queue & History', badge: logs.length, icon: MessageSquare },
    { id: 'triggers', label: 'Automated Trigger Sandbox', icon: Zap },
    { id: 'templates', label: 'TRAI DLT & WhatsApp Templates', badge: APPROVED_TEMPLATES.length, icon: FileText },
  ];

  const handleSimulateAbsenteeBatch = () => {
    setIsSimulating(true);
    const mockAbsentees = [
      { name: 'Dr. Vivek Sengupta', phone: '+91 98334 45566', studentName: 'Kabir Sengupta', customData: { class_name: 'Class 10-A' } },
      { name: 'Mrs. Neha Bansal', phone: '+91 98445 56677', studentName: 'Tanvi Bansal', customData: { class_name: 'Class 8-B' } },
      { name: 'Mr. Alok Tandon', phone: '+91 98556 67788', studentName: 'Kushagra Tandon', customData: { class_name: 'Class 11-Science' } },
      { name: 'Mrs. Rekha Joshi', phone: '+91 98667 78899', studentName: 'Nikhil Joshi', customData: { class_name: 'Class 9-C' } },
    ];
    startTransition(async () => {
      const res = await triggerAutomatedDispatchAction('RFID_GATE_ABSENTEE', mockAbsentees);
      setIsSimulating(false);
      if (!res.success || !res.logs) {
        toast.error(res.error || 'Failed to dispatch absentee alerts.');
        return;
      }
      setLogs(res.logs);
      setToastMessage(
        `Automated Morning RFID Absentee Batch: ${res.created?.length || 4} guardian SMS alerts dispatched with DLT carrier stamp.`
      );
      setTimeout(() => setToastMessage(null), 6000);
    });
  };

  const handleSimulateFeeReminders = () => {
    setIsSimulating(true);
    const mockDefaulters = [
      { name: 'Shri Rajesh Mehta', phone: '+91 98765 43210', studentName: 'Aarav Mehta', customData: { class_name: 'Class 10-A', amount: '19,500', due_date: '15-Jan-2027', pay_link: 'dpga.vidyaos.app/pay/a10' } },
      { name: 'Mrs. Sunita Sharma', phone: '+91 98112 23344', studentName: 'Diya Sharma', customData: { class_name: 'Class 6-B', amount: '14,200', due_date: '15-Jan-2027', pay_link: 'dpga.vidyaos.app/pay/d6' } },
      { name: 'Mr. Arvind Saxena', phone: '+91 98223 34455', studentName: 'Kunal Saxena', customData: { class_name: 'Class 9-A', amount: '16,800', due_date: '15-Jan-2027', pay_link: 'dpga.vidyaos.app/pay/k9' } },
    ];
    startTransition(async () => {
      const res = await triggerAutomatedDispatchAction('FEE_DUE_REMINDER', mockDefaulters);
      setIsSimulating(false);
      if (!res.success || !res.logs) {
        toast.error(res.error || 'Failed to execute fee reminder batch.');
        return;
      }
      setLogs(res.logs);
      setToastMessage(
        `Fee Reminder Campaign: ${res.created?.length || 3} personalized WhatsApp notices dispatched with encrypted pay links.`
      );
      setTimeout(() => setToastMessage(null), 6000);
    });
  };

  const handleManualSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeMessage.trim()) return;

    startTransition(async () => {
      const res = await sendManualDispatchAction({
        channel: composeChannel,
        recipientPhone: composePhone,
        recipientName: composeRecipient,
        studentName: composeStudent,
        content: composeMessage,
      });
      if (!res.success || !res.logs) {
        toast.error(res.error || 'Failed to send manual message.');
        return;
      }
      setLogs(res.logs);
      setToastMessage(`Direct ${composeChannel} successfully dispatched to ${composePhone}.`);
      setTimeout(() => setToastMessage(null), 5000);
    });
  };

  const filteredLogs = logs.filter((log) => {
    const matchesChannel = channelFilter === 'ALL' || log.channel === channelFilter;
    const matchesQuery =
      log.recipientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.recipientPhone.includes(searchQuery) ||
      log.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesChannel && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs sm:text-sm flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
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
              <Smartphone className="h-5 w-5 text-blue-600" />
              Automated SMS & WhatsApp Communication Gateway
            </h1>
            <Badge variant="indigo" className="text-xs">TRAI DLT Verified</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated event-driven dispatches: morning RFID absentee alerts, term fee due notices, exam hall ticket links, and live fleet broadcasts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-xs flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Carrier Routes Live
          </Badge>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">Total Dispatched</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{logs.length} Messages</div>
            <p className="text-[11px] text-slate-500 mt-1">Real-time gateway stream</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">Delivery Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">100.0%</div>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">Zero carrier drops</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">Average Carrier Latency</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">1,025 ms</div>
            <p className="text-[11px] text-slate-500 mt-1">Airtel / Jio DLT + Meta Cloud</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">Registered DLT Templates</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{APPROVED_TEMPLATES.length} Approved</div>
            <p className="text-[11px] text-slate-500 mt-1">TRAI Category: Educational</p>
          </CardContent>
        </Card>
      </div>

      {/* SubTabBar Navigation */}
      <SubTabBar tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: Live Dispatch Queue & History */}
      {activeTab === 'logs' && (
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="pb-4 border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-sm font-bold text-slate-900">
                  Carrier Dispatch & Real-Time Delivery Stream
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Audit trail of all automated and manual parental communications with carrier timestamps.
                </CardDescription>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search phone or student..."
                    className="text-xs h-8 pl-8 w-44 sm:w-56"
                  />
                </div>

                <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50 text-xs">
                  <button
                    onClick={() => setChannelFilter('ALL')}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                      channelFilter === 'ALL' ? 'bg-white shadow-2xs text-blue-700' : 'text-slate-600'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setChannelFilter('SMS')}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                      channelFilter === 'SMS' ? 'bg-white shadow-2xs text-blue-700' : 'text-slate-600'
                    }`}
                  >
                    SMS
                  </button>
                  <button
                    onClick={() => setChannelFilter('WHATSAPP')}
                    className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                      channelFilter === 'WHATSAPP' ? 'bg-white shadow-2xs text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    WhatsApp
                  </button>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 w-24">Channel</th>
                    <th className="py-2.5 px-4">Recipient & Student</th>
                    <th className="py-2.5 px-4">Message Body</th>
                    <th className="py-2.5 px-4 w-36">DLT / Meta Ref</th>
                    <th className="py-2.5 px-4 w-28">Status</th>
                    <th className="py-2.5 px-4 w-28 text-right">Dispatched</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            log.channel === 'SMS'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {log.channel === 'SMS' ? (
                            <Smartphone className="h-3 w-3" />
                          ) : (
                            <MessageSquare className="h-3 w-3" />
                          )}
                          {log.channel}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{log.recipientName}</p>
                        <p className="text-[11px] font-mono text-slate-500">{log.recipientPhone}</p>
                        <p className="text-[10px] text-blue-600 mt-0.5">Ward: {log.studentName}</p>
                      </td>

                      <td className="py-3 px-4 max-w-md">
                        <p className="text-slate-700 leading-relaxed text-[11px]">
                          {log.content}
                        </p>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-[10px] text-slate-500 block">
                          {log.dltTemplateId}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Latency: {log.deliveryLatencyMs}ms
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          {log.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {log.dispatchedAt}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: Automated Trigger Sandbox & Manual Dispatch */}
      {activeTab === 'triggers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Automated Event Simulators */}
          <div className="md:col-span-2 space-y-4">
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Instant Automated Event Triggers
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Simulate campus operations events that automatically generate and dispatch carrier notifications.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {/* Trigger 1: RFID Absentee Alert */}
                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-blue-100 text-blue-800 text-[10px]">Morning Assembly Trigger</Badge>
                      <span className="font-bold text-xs text-slate-900">Morning RFID Absentee Broadcast</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Scans the 08:30 AM muster roll and generates compliant SMS alerts to parents of all unverified students.
                    </p>
                  </div>
                  <Button
                    onClick={handleSimulateAbsenteeBatch}
                    disabled={isSimulating}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 gap-1.5 shrink-0 shadow-xs"
                  >
                    {isSimulating ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Trigger Absentee SMS</span>
                  </Button>
                </div>

                {/* Trigger 2: Fee Due WhatsApp Reminders */}
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">Accounts &amp; Fees</Badge>
                      <span className="font-bold text-xs text-slate-900">Quarter 4 Fee Due WhatsApp Campaign</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Queries unpaid tuition fee allocations and dispatches encrypted WhatsApp reminders with instant pay links.
                    </p>
                  </div>
                  <Button
                    onClick={handleSimulateFeeReminders}
                    disabled={isSimulating}
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 gap-1.5 shrink-0 shadow-xs"
                  >
                    {isSimulating ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Dispatch WhatsApp Reminders</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Manual Dispatch Desk */}
          <div>
            <Card className="border-slate-200 shadow-xs h-full flex flex-col justify-between">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Send className="h-4 w-4 text-blue-600" />
                  Quick Compose &amp; Send
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Direct emergency message to an individual guardian.
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleManualSend}>
                <CardContent className="pt-4 space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Carrier Channel</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setComposeChannel('SMS')}
                        className={`p-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          composeChannel === 'SMS' ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200'
                        }`}
                      >
                        SMS (DLT)
                      </button>
                      <button
                        type="button"
                        onClick={() => setComposeChannel('WHATSAPP')}
                        className={`p-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          composeChannel === 'WHATSAPP' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200'
                        }`}
                      >
                        WhatsApp
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Recipient Mobile Number *</label>
                    <Input
                      value={composePhone}
                      onChange={(e) => setComposePhone(e.target.value)}
                      className="text-xs h-8 font-mono"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Guardian Name</label>
                      <Input
                        value={composeRecipient}
                        onChange={(e) => setComposeRecipient(e.target.value)}
                        className="text-xs h-8"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Student Name</label>
                      <Input
                        value={composeStudent}
                        onChange={(e) => setComposeStudent(e.target.value)}
                        className="text-xs h-8"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Message Content</label>
                    <textarea
                      rows={3}
                      value={composeMessage}
                      onChange={(e) => setComposeMessage(e.target.value)}
                      className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                      <span>GSM Standard: 160 Chars</span>
                      <span>{composeMessage.length} Characters</span>
                    </div>
                  </div>
                </CardContent>

                <div className="p-4 border-t border-slate-100 bg-slate-50/50 rounded-b-xl">
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full text-xs h-8 bg-blue-600 hover:bg-blue-700 text-white gap-1.5 shadow-xs"
                  >
                    <Send className="h-3 w-3" />
                    <span>Send Transactional Message</span>
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: DLT & WhatsApp Template Registry */}
      {activeTab === 'templates' && (
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="pb-4 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900">
              Government TRAI DLT & Meta WhatsApp Approved Templates
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Registered template strings and dynamic placeholders verified for 100% carrier delivery compliance.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 p-0">
            <div className="divide-y divide-slate-100">
              {APPROVED_TEMPLATES.map((tmpl) => (
                <div key={tmpl.id} className="p-4 space-y-2 hover:bg-slate-50/50 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          tmpl.channel === 'SMS' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {tmpl.channel}
                      </span>
                      <h4 className="font-bold text-xs text-slate-900">{tmpl.title}</h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] font-mono text-slate-600">
                        {tmpl.dltTemplateId}
                      </Badge>
                      <Badge variant="success" className="text-[10px]">TRAI Active</Badge>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs font-mono text-slate-800 leading-relaxed">
                    {tmpl.templateBody}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Dynamic Variables:
                    </span>
                    {tmpl.variables.map((v) => (
                      <span
                        key={v}
                        className="text-[10px] font-mono bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200"
                      >
                        &#123;&#123;{v}&#125;&#125;
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
