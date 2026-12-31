'use client';

import React, { useState } from 'react';
import { DoorOpen, ShieldAlert, Flame, ShieldCheck } from 'lucide-react';
import { GatepassManager } from './gatepass-manager';
import { PocsoSafetyManager } from './pocso-safety-manager';
import { DisasterManagementManager } from './disaster-management-manager';
import { AuditConsole } from '@/components/modules/platform/audit-console';
import { AuditEvent } from '@/modules/security/dpdp-compliance';
import type { SafetyAuditItem, SafetyIncidentReport } from '@/modules/security/pocso-safety';
import type { StudentEarlyGatepass, VisitorPass } from '@/modules/security/gatepass';
import type { PortalDisasterState } from '@/lib/database/repository';

export function AdminSecurityDesk({
  auditEvents,
  initialSafetyIncidents,
  initialSafetyChecklist,
  initialVisitors,
  initialGatepasses,
  initialDisasterState,
}: {
  auditEvents?: AuditEvent[];
  initialSafetyIncidents?: SafetyIncidentReport[];
  initialSafetyChecklist?: SafetyAuditItem[];
  initialVisitors?: VisitorPass[];
  initialGatepasses?: StudentEarlyGatepass[];
  initialDisasterState?: PortalDisasterState;
}) {
  const [activeTab, setActiveTab] = useState<'gatepass' | 'pocso-safety' | 'disaster' | 'dpdp-audit'>('gatepass');

  return (
    <div className="space-y-6">
      {/* Top Tab Bar */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('gatepass')}
          className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'gatepass'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <DoorOpen className="h-4 w-4" />
          Campus Gate Security & Visitor Gatepasses
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pocso-safety')}
          className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'pocso-safety'
              ? 'border-rose-600 text-rose-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <ShieldAlert className="h-4 w-4" />
          POCSO Child Protection & Safety Committee Desk
          <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            Mandatory
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('disaster')}
          className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'disaster'
              ? 'border-red-600 text-red-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Flame className="h-4 w-4 text-red-600" />
          Fire Safety NOC & Evacuation Mock Drills
          <span className="bg-red-100 text-red-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            CBSE Cl. 2.4.9
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dpdp-audit')}
          className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
            activeTab === 'dpdp-audit'
              ? 'border-indigo-600 text-indigo-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <ShieldCheck className="h-4 w-4 text-indigo-600" />
          Activity &amp; DPDP Act 2023 Audit Trail
        </button>
      </div>

      {activeTab === 'gatepass' ? (
        <GatepassManager
          initialVisitors={initialVisitors}
          initialGatepasses={initialGatepasses}
        />
      ) : activeTab === 'pocso-safety' ? (
        <PocsoSafetyManager
          role="admin"
          initialIncidents={initialSafetyIncidents}
          initialChecklist={initialSafetyChecklist}
        />
      ) : activeTab === 'disaster' ? (
        <DisasterManagementManager initialState={initialDisasterState} />
      ) : (
        <AuditConsole
          initialEvents={auditEvents}
          title="Institutional Activity & DPDP Act 2023 Compliance Trail"
        />
      )}
    </div>
  );
}
