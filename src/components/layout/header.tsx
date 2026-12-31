'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Bell,
  CalendarDays,
  ShieldCheck,
  Menu,
  CheckCheck,
  AlertCircle,
  CheckCircle2,
  Bus,
  Smartphone,
} from 'lucide-react';
import { CommandPalette } from './command-palette';
import { resolvePortalRoleFromPath } from '@/lib/portal/role';

interface HeaderProps {
  currentRole: string;
  userName: string;
  onToggleMobileSidebar?: () => void;
}

interface CampusNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  href: string;
  category: 'approval' | 'sms' | 'fleet' | 'compliance';
  read: boolean;
}

const ROLE_NOTIFICATIONS: Record<string, CampusNotification[]> = {
  school_admin: [
    {
      id: 'adm-1',
      title: '4 Pending Workflow Approvals',
      detail: '2 staff leave requests, 1 EWS concession & 1 Science Lab indent awaiting sign-off.',
      time: '12 mins ago',
      href: '/portal/admin/approvals',
      category: 'approval',
      read: false,
    },
    {
      id: 'adm-2',
      title: 'Morning RFID Absentee SMS Batch',
      detail: 'Scheduled absentee alerts queued via TRAI DLT carrier gateway.',
      time: '45 mins ago',
      href: '/portal/admin/communication/dispatch',
      category: 'sms',
      read: false,
    },
    {
      id: 'adm-3',
      title: 'Bus Route 4 — Fitness & GPS Check',
      detail: 'DL-01-TA-4920 telematics active at Vasant Vihar. Annual RTO fitness due in 18 days.',
      time: '2 hrs ago',
      href: '/portal/admin/transport',
      category: 'fleet',
      read: false,
    },
    {
      id: 'adm-4',
      title: 'CBSE Class 10 LOC Verification Ready',
      detail: 'All Class 10 candidates verified with UDISE+ PEN numbers.',
      time: 'Yesterday',
      href: '/portal/admin/exams',
      category: 'compliance',
      read: true,
    },
  ],
  teacher: [
    {
      id: 'tch-1',
      title: 'Class 10-A Morning Muster Pending Sync',
      detail: 'Verify daily roll call and sync absentee summary for Section 10-A.',
      time: '15 mins ago',
      href: '/portal/teacher/attendance',
      category: 'approval',
      read: false,
    },
    {
      id: 'tch-2',
      title: 'Mid-Term CBSE Marks Entry Open',
      detail: 'Update Class 10 Mathematics Standard & Science grades before lock.',
      time: '1 hr ago',
      href: '/portal/teacher/marks',
      category: 'compliance',
      read: false,
    },
    {
      id: 'tch-3',
      title: 'Parent-Teacher Meeting (PTM) Slots Booked',
      detail: '3 guardian appointments scheduled for Class 10-A consultation desk.',
      time: '3 hrs ago',
      href: '/portal/teacher/ptm',
      category: 'sms',
      read: true,
    },
  ],
  parent: [
    {
      id: 'par-1',
      title: 'Quarter 4 Fee Statement Ready',
      detail: 'View itemized tuition allocations or download triplicate PDF receipts.',
      time: '20 mins ago',
      href: '/portal/parent/fees',
      category: 'approval',
      read: false,
    },
    {
      id: 'par-2',
      title: 'Term Progress Report Card Available',
      detail: 'Scholastic 9-point grades and co-scholastic evaluation updated.',
      time: '2 hrs ago',
      href: '/portal/parent/reports',
      category: 'compliance',
      read: false,
    },
    {
      id: 'par-3',
      title: 'Live School Bus GPS — Route 4',
      detail: 'Vehicle DL-01-TA-4920 active on Vasant Vihar morning loop.',
      time: 'Today, 07:45 AM',
      href: '/portal/parent/transport',
      category: 'fleet',
      read: true,
    },
  ],
  student: [
    {
      id: 'stu-1',
      title: 'CBT Practice Test & Assignments Active',
      detail: 'Submit pending coursework or launch timed Mathematics & Science CBT quiz.',
      time: '30 mins ago',
      href: '/portal/student/homework',
      category: 'approval',
      read: false,
    },
    {
      id: 'stu-2',
      title: 'CBSE Term Results & Report Card',
      detail: 'Latest subject marks and cumulative CGPA summary are ready.',
      time: '2 hrs ago',
      href: '/portal/student/results',
      category: 'compliance',
      read: false,
    },
    {
      id: 'stu-3',
      title: 'Board Hall Ticket & Admit Card',
      detail: 'Download or print your verified candidate admit card for Board Exams.',
      time: 'Yesterday',
      href: '/portal/student/admit-card',
      category: 'compliance',
      read: true,
    },
  ],
  platform_super_admin: [
    {
      id: 'plt-1',
      title: 'Tenant Cluster & Database Health Optimal',
      detail: 'All multi-tenant Supabase schemas & regional gateways operational.',
      time: '10 mins ago',
      href: '/platform/health',
      category: 'compliance',
      read: false,
    },
    {
      id: 'plt-2',
      title: 'Immutable Audit Trail Active',
      detail: 'Inspect platform-wide DPDP access, onboarding, and billing events.',
      time: '1 hr ago',
      href: '/platform/audit',
      category: 'approval',
      read: false,
    },
  ],
};

export function Header({ currentRole, userName, onToggleMobileSidebar }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});

  const effectiveRole = resolvePortalRoleFromPath(pathname, currentRole);
  const roleNotifs = ROLE_NOTIFICATIONS[effectiveRole] || ROLE_NOTIFICATIONS.school_admin;
  const notifications = roleNotifs.map((n) => ({
    ...n,
    read: readIds[n.id] ?? n.read,
  }));

  const displayName =
    effectiveRole === 'teacher'
      ? 'Mrs. Sunita Deshmukh'
      : effectiveRole === 'parent'
      ? 'Parent Guardian Desk'
      : effectiveRole === 'student'
      ? 'Student Workspace'
      : effectiveRole === 'platform_super_admin'
      ? 'Platform Super Admin'
      : userName;

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNotifOpen(false);
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleRoleChange = (newRole: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('role', newRole);
    if (newRole !== 'parent') {
      params.delete('childId');
    }

    let targetRoute = '/portal/admin';
    if (newRole === 'teacher') targetRoute = '/portal/teacher';
    if (newRole === 'parent') targetRoute = '/portal/parent';
    if (newRole === 'student') targetRoute = '/portal/student';
    if (newRole === 'platform_super_admin') targetRoute = '/platform';

    router.push(`${targetRoute}?${params.toString()}`);
  };

  const markAllRead = () => {
    setReadIds((prev) => {
      const next = { ...prev };
      for (const n of roleNotifs) next[n.id] = true;
      return next;
    });
  };

  const markSingleRead = (id: string) => {
    setReadIds((prev) => ({ ...prev, [id]: true }));
    setNotifOpen(false);
  };

  const renderNotifIcon = (category: CampusNotification['category']) => {
    if (category === 'approval') return <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />;
    if (category === 'sms') return <Smartphone className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />;
    if (category === 'fleet') return <Bus className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />;
    return <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />;
  };

  return (
    <>
      <header className="h-16 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-4 sticky top-0 z-30 shadow-[0_1px_2px_rgba(0,0,0,0.02)] no-print">
        {/* Mobile Hamburger & Command Palette Trigger */}
        <div className="flex items-center gap-2 flex-1 min-w-0 max-w-md">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Toggle navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex-1 min-w-0 relative text-left pl-9 pr-3 sm:pr-14 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-400 hover:bg-white hover:border-blue-400 hover:text-slate-600 transition-all shadow-2xs cursor-pointer"
          >
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <span className="truncate block">
              {effectiveRole === 'teacher'
                ? 'Search classes, attendance, marks, HPC...'
                : effectiveRole === 'parent'
                ? 'Search ward fees, bus GPS, PTM, report card...'
                : effectiveRole === 'student'
                ? 'Search timetable, homework, library, HPC...'
                : effectiveRole === 'platform_super_admin'
                ? 'Search tenants, health probes, audit logs...'
                : 'Search desks, students, fees, SMS...'}
            </span>
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:flex items-center gap-0.5">
              <kbd className="text-[10px] font-mono bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-400 shadow-2xs">
                ⌘K
              </kbd>
            </div>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3 relative">
          {/* Academic Session Pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 shadow-2xs">
            <CalendarDays className="h-3.5 w-3.5 text-blue-600" />
            <span className="font-semibold text-slate-800">AY 2025-26</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>

          {/* Portal & Role Switcher (visible only to privileged school/platform operators) */}
          {(currentRole === 'school_admin' ||
            currentRole === 'platform_super_admin' ||
            currentRole === 'principal') && (
            <div className="flex items-center gap-1.5 bg-blue-50/90 border border-blue-200 rounded-xl px-2.5 py-1.5 text-xs text-blue-900 shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600 shrink-0" />
              <span className="font-medium text-[11px] text-blue-700 hidden md:inline">Role:</span>
              <select
                value={effectiveRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                aria-label="Switch active portal view"
                className="bg-transparent font-bold text-blue-900 text-xs cursor-pointer focus:outline-none"
              >
                <option value="school_admin">School Admin</option>
                <option value="teacher">Teacher Portal</option>
                <option value="parent">Parent Portal</option>
                <option value="student">Student Portal</option>
                {currentRole === 'platform_super_admin' && (
                  <option value="platform_super_admin">Platform Super Admin</option>
                )}
              </select>
            </div>
          )}

          {/* Notification Bell & Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="h-9 w-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600 relative cursor-pointer transition-colors shadow-2xs"
              title="Campus Notifications"
              aria-label="Toggle campus notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotifOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-11 w-[min(calc(100vw-2rem),24rem)] bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Campus Activity &amp; Alerts</h4>
                      <p className="text-[10px] text-slate-500">{unreadCount} unread notifications</p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => markSingleRead(n.id)}
                        className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors ${
                          n.read ? 'opacity-70' : 'bg-blue-50/25'
                        }`}
                      >
                        {renderNotifIcon(n.category)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">{n.title}</span>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{n.detail}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User Identity Profile */}
          <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white flex items-center justify-center font-bold text-xs shadow-xs ring-2 ring-indigo-50">
              {displayName ? displayName.slice(0, 2).toUpperCase() : 'AD'}
            </div>
            <div className="hidden lg:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-900 leading-tight">
                {displayName}
              </span>
              <span className="text-[10px] font-medium text-slate-500 capitalize">
                {effectiveRole.replace(/_/g, ' ')}
              </span>
            </div>
          </div>
        </div>
      </header>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        role={effectiveRole}
      />
    </>
  );
}
