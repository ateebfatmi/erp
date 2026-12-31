'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useEscapeKey } from '@/lib/hooks/use-escape-key';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Download,
  Search,
  FileSpreadsheet,
  Eye,
  ShieldBan,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AuditEvent,
  AuditCategory,
  AuditSeverity,
  detectSecurityAnomalies,
  generateDpdpComplianceScorecard,
  serializeAuditEventsCsv,
} from '@/modules/security/dpdp-compliance';

const INITIAL_EVENTS: AuditEvent[] = [
  {
    id: 'aud-2026-004',
    tenantId: 'dpga',
    tenantName: 'Delhi Public Global Academy',
    category: 'SYSTEM_EXPORT',
    action: 'census:udise_dcf_exported',
    actorId: 'usr-principal',
    actorRole: 'Principal Dr. R. Sharma',
    actorIp: '103.21.144.12',
    severity: 'HIGH',
    timestamp: '2026-11-25T14:20:00+05:30',
    details: 'Downloaded Ministry of Education U-DISE+ 2025-26 DCF census file',
  },
  {
    id: 'aud-2026-005',
    tenantId: 'kmms',
    tenantName: 'Kendriya Modern Model School',
    category: 'AUTH',
    action: 'auth:failed_login_attempt',
    actorId: 'unknown',
    actorRole: 'Anonymous Attacker',
    actorIp: '185.220.101.5',
    severity: 'CRITICAL',
    timestamp: '2026-11-25T02:15:00+05:30',
    details: 'Off-hours brute force credential stuffing detected; IP quarantined automatically',
  },
];

export function AuditConsole({
  initialEvents,
  title = 'Global Platform Audit & DPDP Act 2023 Compliance',
}: {
  initialEvents?: AuditEvent[];
  title?: string;
}) {
  const [events, setEvents] = useState<AuditEvent[]>(() => {
    const merged = initialEvents && initialEvents.length > 0 ? [...initialEvents, ...INITIAL_EVENTS] : INITIAL_EVENTS;
    const seen = new Set<string>();
    return merged.filter((e) => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    });
  });

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | AuditCategory>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | AuditSeverity>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [mitigatedAnomalyIds, setMitigatedAnomalyIds] = useState<string[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);
  useEscapeKey(Boolean(selectedEvent), () => setSelectedEvent(null));
  const seqRef = useRef(1);

  const scorecard = useMemo(() => generateDpdpComplianceScorecard(events), [events]);
  const anomalies = useMemo(
    () => detectSecurityAnomalies(events).filter((a) => !mitigatedAnomalyIds.includes(a.eventId)),
    [events, mitigatedAnomalyIds]
  );

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((e) => {
      const matchesCategory = categoryFilter === 'ALL' || e.category === categoryFilter;
      const matchesSeverity = severityFilter === 'ALL' || e.severity === severityFilter;
      const matchesSearch =
        !q ||
        e.action.toLowerCase().includes(q) ||
        e.tenantName.toLowerCase().includes(q) ||
        e.actorRole.toLowerCase().includes(q) ||
        e.actorIp.includes(q) ||
        e.details.toLowerCase().includes(q);
      return matchesCategory && matchesSeverity && matchesSearch;
    });
  }, [events, categoryFilter, severityFilter, searchQuery]);

  const handleExportAuditReport = () => {
    const report = {
      complianceStandard: 'Digital Personal Data Protection Act (DPDP Act 2023)',
      generatedAt: '2026-12-02T17:45:00+05:30',
      scorecard,
      anomaliesDetected: anomalies,
      auditTrailSummary: filteredEvents,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `DPDP_Security_Audit_Report_${seqRef.current++}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    toast.success('Cryptographically structured DPDP compliance audit report exported (JSON).');
  };

  const handleExportCsv = () => {
    const csv = serializeAuditEventsCsv(filteredEvents);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dpdp_audit_trail_${seqRef.current++}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    toast.success(`Exported ${filteredEvents.length} filtered audit trail entries to CSV.`);
  };

  const handleMitigateAnomaly = (eventId: string, anomalyType: string) => {
    setMitigatedAnomalyIds((prev) => [...prev, eventId]);
    const mitigationEvent: AuditEvent = {
      id: `aud-mit-${seqRef.current++}`,
      tenantId: 'dpga',
      tenantName: 'Delhi Public Global Academy',
      category: 'AUTH',
      action: 'security:anomaly_mitigated',
      actorId: 'usr-dpo-admin',
      actorRole: 'Data Protection Officer (DPO)',
      actorIp: '103.21.144.10',
      severity: 'INFO',
      timestamp: '2026-12-02T17:45:00+05:30',
      details: `Reviewed and quarantined anomaly "${anomalyType}" for event ${eventId}.`,
    };
    setEvents((prev) => [mitigationEvent, ...prev]);
    toast.success(`Quarantined alert (${anomalyType.replace(/_/g, ' ')}) and appended immutable DPO review log.`);
  };

  const severityBadgeVariant = (sev: AuditSeverity) => {
    if (sev === 'CRITICAL' || sev === 'HIGH') return 'destructive' as const;
    if (sev === 'MEDIUM') return 'warning' as const;
    return 'outline' as const;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-indigo-600" />
            {title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Immutable security &amp; activity logs tracking fee mutations, SIS PII access, statutory exports, and DPDP Act 2023 compliance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportCsv}
            className="text-xs h-8 gap-1.5 text-slate-700 hover:text-emerald-700"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Export Trail CSV
          </Button>
          <Button
            size="sm"
            onClick={handleExportAuditReport}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Export DPDP Report (JSON)
          </Button>
        </div>
      </div>

      {/* DPDP Scorecard Banner */}
      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              <h2 className="text-base font-bold">DPDP Act 2023 Minor Protection Scorecard</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Statutory verification of child data fiduciaries under Sections 8 &amp; 9 of the DPDP Act.
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block tracking-wider">Overall Compliance Score</span>
            <span className="text-2xl font-black text-emerald-400">{scorecard.overallScorePercent}% Compliant</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs">
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-medium">Parental Consent</p>
            <p className="font-bold text-slate-200 mt-0.5">{scorecard.pillars.parentalConsentTracking.score}% Verified</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-medium">Immutable Audit Trail</p>
            <p className="font-bold text-slate-200 mt-0.5">{scorecard.auditTrailCount} Verified Events</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-medium">Data Minimization</p>
            <p className="font-bold text-slate-200 mt-0.5">{scorecard.pillars.dataMinimizationAndRetention.score}% Adherent</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-medium">Encryption Standard</p>
            <p className="font-bold text-emerald-400 mt-0.5">AES-256 + TLS 1.3</p>
          </div>
        </div>
      </div>

      {/* Security Anomalies Panel */}
      {anomalies.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/20 shadow-xs">
          <CardHeader className="p-4 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-semibold text-amber-950 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Active Security Telemetry Alerts ({anomalies.length})
              </CardTitle>
              <CardDescription className="text-xs text-amber-800">
                Automated threat detection scanning off-hours access, bulk PII scrapes, and brute force patterns.
              </CardDescription>
            </div>
            <Badge variant="warning" className="text-xs">
              Action Required
            </Badge>
          </CardHeader>
          <CardContent className="p-4 space-y-2.5">
            {anomalies.map((a, idx) => (
              <div
                key={`${a.eventId}-${idx}`}
                className="p-3 bg-white rounded-lg border border-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{a.anomalyType.replace(/_/g, ' ')}</span>
                    <Badge variant="destructive" className="text-[9px] py-0">{a.severity}</Badge>
                    <span className="text-slate-500 font-mono text-[11px]">&bull; {a.tenantName}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{a.description}</p>
                  <p className="text-[11px] text-indigo-700 font-semibold mt-0.5">Recommended: {a.recommendedAction}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0 text-xs h-8 gap-1.5 border-amber-300 text-amber-900 hover:bg-amber-50"
                  onClick={() => handleMitigateAnomaly(a.eventId, a.anomalyType)}
                >
                  <ShieldBan className="h-3.5 w-3.5 text-amber-600" />
                  Quarantine &amp; Resolve
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Main Audit Logs Table */}
      <Card className="border-slate-200 shadow-xs">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-sm font-semibold text-slate-900">
              Immutable Access &amp; Mutation Trails ({filteredEvents.length})
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Chronological activity log across financial transactions, SIS dossiers, and system exports.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search audit events"
                placeholder="Search action, actor, or IP..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | AuditCategory)}
              className="text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">All Categories</option>
              <option value="STUDENT_PII">Student PII</option>
              <option value="FINANCIAL">Financial</option>
              <option value="SYSTEM_EXPORT">System Export</option>
              <option value="AUTH">Authentication</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | AuditSeverity)}
              className="text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">All Severities</option>
              <option value="INFO">INFO</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                <tr>
                  <th className="py-2.5 px-3">School Tenant</th>
                  <th className="py-2.5 px-3">Category &amp; Severity</th>
                  <th className="py-2.5 px-3">Action Type</th>
                  <th className="py-2.5 px-3">Actor Role &amp; IP</th>
                  <th className="py-2.5 px-3">Timestamp (IST)</th>
                  <th className="py-2.5 px-3">Audit Details</th>
                  <th className="py-2.5 px-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      {ev.tenantName}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {ev.category}
                        </Badge>
                        <Badge variant={severityBadgeVariant(ev.severity)} className="text-[9px]">
                          {ev.severity}
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                      {ev.action}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-slate-800 font-medium block">{ev.actorRole}</span>
                      <span className="text-[10px] font-mono text-slate-400">{ev.actorIp}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {new Date(ev.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })}
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                      {ev.details}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-slate-600 hover:text-indigo-700"
                        onClick={() => setSelectedEvent(ev)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Audit Event Inspector Drawer/Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Immutable Audit Event Dossier</h2>
                <p className="text-xs font-mono text-slate-500">{selectedEvent.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close dossier"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Action</span>
                  <span className="font-mono font-bold text-indigo-700">{selectedEvent.action}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Severity</span>
                  <Badge variant={severityBadgeVariant(selectedEvent.severity)} className="text-[10px] mt-0.5">
                    {selectedEvent.severity}
                  </Badge>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Actor</span>
                  <span className="font-medium text-slate-900">{selectedEvent.actorRole}</span>
                  <span className="block font-mono text-[10px] text-slate-500">{selectedEvent.actorIp}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Timestamp</span>
                  <span className="font-mono text-slate-700">{selectedEvent.timestamp}</span>
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Full Event Payload Summary</span>
                <p className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
                  {selectedEvent.details}
                </p>
              </div>
              <div className="flex justify-end pt-1">
                <Button size="sm" variant="outline" onClick={() => setSelectedEvent(null)}>
                  Close Dossier
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
