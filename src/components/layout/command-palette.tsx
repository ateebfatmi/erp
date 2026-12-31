'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  Users,
  CreditCard,
  FileSpreadsheet,
  Smartphone,
  Award,
  CheckCircle2,
  Bus,
  BookOpen,
  ShieldAlert,
  Calendar,
  FileText,
  ArrowRight,
  X,
  Briefcase,
  Boxes,
  GraduationCap,
} from 'lucide-react';

export interface CommandEntry {
  id: string;
  title: string;
  subtitle: string;
  category: 'Navigation Desk' | 'Quick Action' | 'Campus Record';
  href: string;
  keywords: string[];
}

export const GLOBAL_COMMANDS: CommandEntry[] = [
  {
    id: 'cmd-exec',
    title: 'Executive Dashboard',
    subtitle: 'Institutional KPIs, daily collections & attendance pulse',
    category: 'Navigation Desk',
    href: '/portal/admin',
    keywords: ['dashboard', 'home', 'overview', 'kpi'],
  },
  {
    id: 'cmd-approvals',
    title: 'Approvals & Workflow Governance',
    subtitle: 'Leave sign-offs, fee concessions, purchase indents & TC approvals',
    category: 'Navigation Desk',
    href: '/portal/admin/approvals',
    keywords: ['approvals', 'workflow', 'concession', 'indent', 'leave'],
  },
  {
    id: 'cmd-imports',
    title: 'Excel Data Migration & Bulk Import Studio',
    subtitle: 'Upload .xlsx/.csv, pre-flight sibling matching & opening fee balances',
    category: 'Quick Action',
    href: '/portal/admin/imports',
    keywords: ['excel', 'xlsx', 'csv', 'import', 'migration', 'bulk upload'],
  },
  {
    id: 'cmd-fees',
    title: 'Fees, Cashier Counter & Triplicate Receipts',
    subtitle: 'Collect fees, print 3-part A4 receipts, Tally XML bridge',
    category: 'Navigation Desk',
    href: '/portal/admin/fees',
    keywords: ['fees', 'receipt', 'triplicate', 'tally', 'cashier', 'razorpay', 'ledger'],
  },
  {
    id: 'cmd-dispatch',
    title: 'Automated SMS & WhatsApp Gateway',
    subtitle: 'TRAI DLT templates, morning RFID absentee alerts, fee reminders',
    category: 'Quick Action',
    href: '/portal/admin/communication/dispatch',
    keywords: ['sms', 'whatsapp', 'dlt', 'alerts', 'broadcast', 'notification'],
  },
  {
    id: 'cmd-students',
    title: 'Student SIS, TC & Inclusion Suite',
    subtitle: 'Enrollments, CBSE 20-point TC, No-Dues clearance & CWSN IEP',
    category: 'Navigation Desk',
    href: '/portal/admin/students',
    keywords: ['students', 'sis', 'tc', 'transfer certificate', 'clearance', 'cwsn'],
  },
  {
    id: 'cmd-exams',
    title: 'Assessment, CBSE LOC & Admit Cards',
    subtitle: 'Pariksha Sangam, 360° HPC, Question Bank & Hall Tickets',
    category: 'Navigation Desk',
    href: '/portal/admin/exams',
    keywords: ['exams', 'marks', 'loc', 'hpc', 'admit card', 'hall ticket'],
  },
  {
    id: 'cmd-front-office',
    title: 'Front Office, Visitors & Gate Passes',
    subtitle: 'Visitor gate pass printer, call log register & admission CRM enquiries',
    category: 'Navigation Desk',
    href: '/portal/admin/front-office',
    keywords: ['visitors', 'gate pass', 'front office', 'phone', 'postal', 'enquiries'],
  },
  {
    id: 'cmd-holidays',
    title: 'Institutional Holidays & 220-Day Gazette',
    subtitle: 'Holiday calendar & attendance auto-sync engine',
    category: 'Navigation Desk',
    href: '/portal/admin/holidays',
    keywords: ['holidays', 'gazette', 'calendar', 'vacation'],
  },
  {
    id: 'cmd-certificates',
    title: 'Certificate Studio & Template Designer',
    subtitle: 'Design Bonafide/Merit certificates with dynamic tags',
    category: 'Navigation Desk',
    href: '/portal/admin/certificates',
    keywords: ['certificates', 'bonafide', 'merit', 'template'],
  },
  {
    id: 'cmd-homework',
    title: 'Homework & Continuous Evaluation',
    subtitle: 'Distribute coursework, track submissions & grade rubrics',
    category: 'Navigation Desk',
    href: '/portal/admin/homework',
    keywords: ['homework', 'assignments', 'grading', 'evaluation'],
  },
  {
    id: 'cmd-academics-setup',
    title: 'Academic Masters Setup (Classes & Houses)',
    subtitle: 'Class quotas, CBSE subject weighting, 4-House championship & rooms',
    category: 'Navigation Desk',
    href: '/portal/admin/academics/setup',
    keywords: ['classes', 'sections', 'subjects', 'houses', 'rooms'],
  },
  {
    id: 'cmd-transport',
    title: 'Transport & Fleet Telematics Suite',
    subtitle: 'Live GPS bus routes, RTO fitness & trip diesel logs',
    category: 'Navigation Desk',
    href: '/portal/admin/transport',
    keywords: ['transport', 'bus', 'gps', 'routes', 'fleet'],
  },
  {
    id: 'cmd-staff',
    title: 'Faculty HRIS, Biometric & Payroll',
    subtitle: 'EPF/ESI compliance, salary slips, substitution matrix & 50-hr CPD',
    category: 'Navigation Desk',
    href: '/portal/admin/staff',
    keywords: ['staff', 'faculty', 'hr', 'payroll', 'salary', 'biometric', 'cpd'],
  },
  {
    id: 'cmd-inventory',
    title: 'Inventory, Assets & Campus Store',
    subtitle: 'Indents, depreciation, bookstore & uniform POS',
    category: 'Navigation Desk',
    href: '/portal/admin/inventory',
    keywords: ['inventory', 'store', 'uniform', 'indents', 'assets'],
  },
  {
    id: 'cmd-rec-student-1',
    title: 'Aarav Mehta — Class 10-A (Adm: DPGA/2021/1042)',
    subtitle: 'Roll #01 • Attendance 96.2% • View Parent Portal',
    category: 'Campus Record',
    href: '/portal/parent?childId=enr-aarav',
    keywords: ['aarav mehta', '1042', 'class 10', 'student', 'parent'],
  },
  {
    id: 'cmd-rec-student-2',
    title: 'Diya Kapoor — Class 10-B (Adm: DPGA/2021/1055)',
    subtitle: 'Roll #01 • Class 10-B • View Parent Portal',
    category: 'Campus Record',
    href: '/portal/parent?childId=enr-diya',
    keywords: ['diya kapoor', '1055', 'class 10', 'student', 'parent'],
  },
  {
    id: 'cmd-rec-student-3',
    title: 'Ananya Iyer & Rohan Gupta — Class 10-A Directory',
    subtitle: 'DPGA/2021/1043 & DPGA/2022/1105 • Student SIS Roster',
    category: 'Campus Record',
    href: '/portal/admin/students',
    keywords: ['ananya iyer', 'rohan gupta', '1043', '1105', 'sis'],
  },
  {
    id: 'cmd-security',
    title: 'DPDP Act Security, Roles & PII Audit',
    subtitle: 'RBAC permission matrix, guardian consent logs & PII masking',
    category: 'Navigation Desk',
    href: '/portal/admin/security',
    keywords: ['dpdp', 'security', 'privacy', 'rbac', 'audit', 'compliance'],
  },
  {
    id: 'cmd-portal-teacher',
    title: 'Switch to Faculty & Teacher Portal',
    subtitle: 'Attendance register, marks entry, payslips & lesson plans',
    category: 'Quick Action',
    href: '/portal/teacher',
    keywords: ['teacher', 'faculty portal', 'marks', 'payslip'],
  },
  {
    id: 'cmd-portal-parent',
    title: 'Switch to Parent & Guardian Portal',
    subtitle: 'Child selector, fee ledger, report cards, GPS & PTM',
    category: 'Quick Action',
    href: '/portal/parent',
    keywords: ['parent', 'guardian', 'ward', 'fees'],
  },
  {
    id: 'cmd-portal-student',
    title: 'Switch to Student Learning Workspace',
    subtitle: 'My ID card, CBT homework, timetable, results & HPC 360',
    category: 'Quick Action',
    href: '/portal/student',
    keywords: ['student portal', 'timetable', 'homework', 'id card'],
  },
  {
    id: 'cmd-rec-staff-1',
    title: 'Mrs. Sunita Deshmukh — PGT Mathematics',
    subtitle: 'Class Teacher 10-A • Biometric Present • EPF Active',
    category: 'Campus Record',
    href: '/portal/admin/staff',
    keywords: ['sunita deshmukh', 'pgt', 'mathematics', 'faculty'],
  },
  {
    id: 'cmd-rec-bus-4',
    title: 'Bus Route 4 — Vasant Vihar Express (DL-01-TA-4920)',
    subtitle: 'Live GPS 34 km/h • RTO Fitness Verified • 38 Boarded',
    category: 'Campus Record',
    href: '/portal/admin/transport',
    keywords: ['route 4', 'vasant vihar', 'dl-01-ta-4920', 'bus'],
  },
];

export const TEACHER_COMMANDS: CommandEntry[] = [
  {
    id: 'cmd-t-home',
    title: 'Teacher Workbench Home',
    subtitle: 'Today schedule, class homeroom pulse & quick tasks',
    category: 'Navigation Desk',
    href: '/portal/teacher',
    keywords: ['dashboard', 'home', 'teacher', 'workbench'],
  },
  {
    id: 'cmd-t-attendance',
    title: 'Mark Daily Class Attendance',
    subtitle: 'Present/Absent register for assigned sections with live SMS trigger',
    category: 'Quick Action',
    href: '/portal/teacher/attendance',
    keywords: ['attendance', 'roll call', 'present', 'absent'],
  },
  {
    id: 'cmd-t-marks',
    title: 'Enter CBSE Exam Marks & Scholastic Grades',
    subtitle: 'Unit test, half-yearly & practical score sheet entry',
    category: 'Quick Action',
    href: '/portal/teacher/marks',
    keywords: ['marks', 'grades', 'exam', 'score', 'report card'],
  },
  {
    id: 'cmd-t-homework',
    title: 'Assign & Evaluate Homework',
    subtitle: 'Publish assignments and grade student submissions',
    category: 'Navigation Desk',
    href: '/portal/teacher/homework',
    keywords: ['homework', 'assignment', 'rubric', 'evaluate'],
  },
  {
    id: 'cmd-t-diary',
    title: 'Daily Class Diary & Parent Notes',
    subtitle: 'Record classroom notes & circulars for guardians',
    category: 'Quick Action',
    href: '/portal/teacher/diary',
    keywords: ['diary', 'notes', 'daily', 'parent'],
  },
  {
    id: 'cmd-t-ptm',
    title: 'PTM Slot Schedule & Bookings',
    subtitle: 'View booked parent consultations and manage time slots',
    category: 'Navigation Desk',
    href: '/portal/teacher/ptm',
    keywords: ['ptm', 'meeting', 'parent', 'slot'],
  },
  {
    id: 'cmd-t-lesson-plans',
    title: 'Lesson Plans & Syllabus Tracker',
    subtitle: 'Unit completion logs and weekly teaching plan',
    category: 'Navigation Desk',
    href: '/portal/teacher/lesson-plans',
    keywords: ['lesson', 'syllabus', 'curriculum', 'plan'],
  },
  {
    id: 'cmd-t-qbank',
    title: 'CBSE Question Bank Builder',
    subtitle: 'Curate MCQ and competency-based questions',
    category: 'Navigation Desk',
    href: '/portal/teacher/question-bank',
    keywords: ['question bank', 'mcq', 'cbt', 'test'],
  },
  {
    id: 'cmd-t-hpc',
    title: '360° Holistic Progress Card (HPC) Evaluations',
    subtitle: 'Record NEP 2020 co-scholastic & socio-emotional remarks',
    category: 'Navigation Desk',
    href: '/portal/teacher/hpc',
    keywords: ['hpc', 'holistic', 'nep', 'evaluation'],
  },
  {
    id: 'cmd-t-payroll',
    title: 'My Salary Slips, EPF & Form 16',
    subtitle: 'Monthly payslips, deductions & tax statement',
    category: 'Navigation Desk',
    href: '/portal/teacher/payroll',
    keywords: ['salary', 'payslip', 'epf', 'tax', 'payroll'],
  },
  {
    id: 'cmd-t-leave',
    title: 'Apply Leave & My Attendance',
    subtitle: 'Submit casual/medical leave & check punch history',
    category: 'Quick Action',
    href: '/portal/teacher/leave',
    keywords: ['leave', 'cl', 'ml', 'attendance', 'punch'],
  },
  {
    id: 'cmd-t-cpd',
    title: 'CBSE 50-Hour CPD Training Log',
    subtitle: 'Track mandatory annual faculty development hours',
    category: 'Navigation Desk',
    href: '/portal/teacher/cpd',
    keywords: ['cpd', 'training', 'workshop', 'cbse'],
  },
  {
    id: 'cmd-t-timetable',
    title: 'My Teaching Timetable & Calendar',
    subtitle: 'Weekly period matrix and substitution schedule',
    category: 'Navigation Desk',
    href: '/portal/teacher/timetable',
    keywords: ['timetable', 'periods', 'schedule', 'calendar'],
  },
];

export const PARENT_COMMANDS: CommandEntry[] = [
  {
    id: 'cmd-p-home',
    title: 'Parent Overview & Ward Summary',
    subtitle: 'Switch between wards, attendance summary & fee alerts',
    category: 'Navigation Desk',
    href: '/portal/parent',
    keywords: ['home', 'overview', 'ward', 'child', 'parent'],
  },
  {
    id: 'cmd-p-fees',
    title: 'Fee Ledger, Installments & Online Receipts',
    subtitle: 'View pending dues, pay term fees & download official receipts',
    category: 'Quick Action',
    href: '/portal/parent/fees',
    keywords: ['fees', 'pay', 'receipt', 'ledger', 'tuition', 'tax'],
  },
  {
    id: 'cmd-p-attendance',
    title: 'Ward Daily Attendance & Gate Punches',
    subtitle: 'Monthly attendance percentage & RFID entry logs',
    category: 'Navigation Desk',
    href: '/portal/parent/attendance',
    keywords: ['attendance', 'rfid', 'present', 'absent'],
  },
  {
    id: 'cmd-p-leave',
    title: 'Apply Student Leave',
    subtitle: 'Submit medical or planned absence requests to class teacher',
    category: 'Quick Action',
    href: '/portal/parent/leave',
    keywords: ['leave', 'absent', 'medical', 'request'],
  },
  {
    id: 'cmd-p-reports',
    title: 'Report Cards & Academic Progress',
    subtitle: 'Term marksheets, CBSE grades & subject analysis',
    category: 'Navigation Desk',
    href: '/portal/parent/reports',
    keywords: ['report card', 'results', 'marks', 'grades'],
  },
  {
    id: 'cmd-p-transport',
    title: 'Live School Bus GPS & Route Stops',
    subtitle: 'Track bus ETA, pickup stop & driver details',
    category: 'Navigation Desk',
    href: '/portal/parent/transport',
    keywords: ['bus', 'transport', 'gps', 'route', 'stop'],
  },
  {
    id: 'cmd-p-ptm',
    title: 'Book Parent-Teacher Meeting (PTM) Slot',
    subtitle: 'Reserve consultation times with subject & class teachers',
    category: 'Quick Action',
    href: '/portal/parent/ptm',
    keywords: ['ptm', 'meeting', 'appointment', 'teacher'],
  },
  {
    id: 'cmd-p-homework',
    title: 'Homework & Diary Sign-Off',
    subtitle: 'Check daily assignments and acknowledge parent diary',
    category: 'Navigation Desk',
    href: '/portal/parent/homework',
    keywords: ['homework', 'diary', 'sign off', 'assignment'],
  },
  {
    id: 'cmd-p-consent',
    title: 'Digital Consent & Excursion Forms',
    subtitle: 'Approve field trips, vaccination camps & DPDP notices',
    category: 'Quick Action',
    href: '/portal/parent/consent',
    keywords: ['consent', 'trip', 'permission', 'form'],
  },
  {
    id: 'cmd-p-helpdesk',
    title: 'Parent Helpdesk & Grievance Tickets',
    subtitle: 'Raise transport, fee, or academic support tickets',
    category: 'Quick Action',
    href: '/portal/parent/helpdesk',
    keywords: ['helpdesk', 'ticket', 'grievance', 'complaint', 'support'],
  },
  {
    id: 'cmd-p-store',
    title: 'Campus Uniform & Book Store',
    subtitle: 'Reserve uniform sets and textbooks for pickup',
    category: 'Navigation Desk',
    href: '/portal/parent/store',
    keywords: ['store', 'uniform', 'books', 'order'],
  },
  {
    id: 'cmd-p-canteen',
    title: 'Smart Canteen Wallet & Menu',
    subtitle: 'Top up ward meal card and check daily purchases',
    category: 'Navigation Desk',
    href: '/portal/parent/canteen',
    keywords: ['canteen', 'wallet', 'lunch', 'food', 'recharge'],
  },
  {
    id: 'cmd-p-certificates',
    title: 'Request Bonafide / Fee Tax Certificates',
    subtitle: 'Download tuition fee certificates & apply for bonafide',
    category: 'Navigation Desk',
    href: '/portal/parent/certificates',
    keywords: ['certificate', 'bonafide', 'tax', '80c'],
  },
  {
    id: 'cmd-p-notices',
    title: 'School Notices & Academic Calendar',
    subtitle: 'Official circulars, holidays & exam schedules',
    category: 'Navigation Desk',
    href: '/portal/parent/notices',
    keywords: ['notices', 'circulars', 'calendar', 'holidays'],
  },
];

export const STUDENT_COMMANDS: CommandEntry[] = [
  {
    id: 'cmd-s-home',
    title: 'Student Workspace Home',
    subtitle: 'Daily classes, pending assignments & exam countdown',
    category: 'Navigation Desk',
    href: '/portal/student',
    keywords: ['home', 'dashboard', 'student', 'workspace'],
  },
  {
    id: 'cmd-s-homework',
    title: 'My Homework & Online CBT Practice',
    subtitle: 'Submit assignments and attempt practice quizzes',
    category: 'Quick Action',
    href: '/portal/student/homework',
    keywords: ['homework', 'cbt', 'quiz', 'assignment', 'submit'],
  },
  {
    id: 'cmd-s-timetable',
    title: 'My Weekly Class Timetable',
    subtitle: 'Period timings, subjects, teachers & room numbers',
    category: 'Navigation Desk',
    href: '/portal/student/timetable',
    keywords: ['timetable', 'periods', 'classes', 'schedule'],
  },
  {
    id: 'cmd-s-results',
    title: 'Exam Results & Score Analysis',
    subtitle: 'Subject marks, CBSE grades & class benchmarks',
    category: 'Navigation Desk',
    href: '/portal/student/results',
    keywords: ['results', 'marks', 'exam', 'grades'],
  },
  {
    id: 'cmd-s-hpc',
    title: 'My 360° Holistic Progress Card',
    subtitle: 'NEP 2020 skills, peer feedback & co-curricular badges',
    category: 'Navigation Desk',
    href: '/portal/student/hpc',
    keywords: ['hpc', 'progress', 'holistic', 'nep'],
  },
  {
    id: 'cmd-s-id-card',
    title: 'Digital Student ID Card',
    subtitle: 'QR-verified school identity & emergency helpline',
    category: 'Navigation Desk',
    href: '/portal/student/id-card',
    keywords: ['id card', 'identity', 'qr', 'badge'],
  },
  {
    id: 'cmd-s-admit-card',
    title: 'Exam Admit Card & Hall Ticket',
    subtitle: 'Download board/term exam roll number slip & seat no',
    category: 'Navigation Desk',
    href: '/portal/student/admit-card',
    keywords: ['admit card', 'hall ticket', 'roll number', 'exam'],
  },
  {
    id: 'cmd-s-library',
    title: 'Digital Library & Book Reservations',
    subtitle: 'Browse catalog, due dates & active borrowed books',
    category: 'Navigation Desk',
    href: '/portal/student/library',
    keywords: ['library', 'books', 'borrow', 'isbn'],
  },
  {
    id: 'cmd-s-atl',
    title: 'Atal Tinkering Lab (ATL) Projects',
    subtitle: 'Robotics kits, lab slots & STEM innovation log',
    category: 'Navigation Desk',
    href: '/portal/student/atl',
    keywords: ['atl', 'robotics', 'lab', 'stem'],
  },
  {
    id: 'cmd-s-ebsb',
    title: 'Ek Bharat Shreshtha Bharat (EBSB) & Clubs',
    subtitle: 'Paired state activities, cultural projects & bagless days',
    category: 'Navigation Desk',
    href: '/portal/student/ebsb',
    keywords: ['ebsb', 'clubs', 'activities', 'bagless'],
  },
  {
    id: 'cmd-s-career',
    title: 'Career Counselling & Alumni Mentorship',
    subtitle: 'Stream explorer, entrance guides & alumni sessions',
    category: 'Navigation Desk',
    href: '/portal/student/career',
    keywords: ['career', 'alumni', 'mentorship', 'college'],
  },
];

export const PLATFORM_COMMANDS: CommandEntry[] = [
  {
    id: 'cmd-plat-overview',
    title: 'Platform Command Center',
    subtitle: 'SaaS MRR, active school tenants & global operational pulse',
    category: 'Navigation Desk',
    href: '/platform',
    keywords: ['platform', 'overview', 'mrr', 'saas'],
  },
  {
    id: 'cmd-plat-tenants',
    title: 'School Tenants Registry',
    subtitle: 'Provision, inspect, suspend, or activate school workspaces',
    category: 'Navigation Desk',
    href: '/platform/tenants',
    keywords: ['tenants', 'schools', 'provisioning', 'suspend'],
  },
  {
    id: 'cmd-plat-plans',
    title: 'SaaS Plans & Capacity Quotas',
    subtitle: 'Starter, Growth & Enterprise tiers and student capacity limits',
    category: 'Navigation Desk',
    href: '/platform/plans',
    keywords: ['plans', 'pricing', 'quotas', 'billing'],
  },
  {
    id: 'cmd-plat-health',
    title: 'Infrastructure & Database Health',
    subtitle: 'Live /api/health telemetry, latency & runtime status',
    category: 'Quick Action',
    href: '/platform/health',
    keywords: ['health', 'database', 'latency', 'uptime'],
  },
  {
    id: 'cmd-plat-audit',
    title: 'Global Audit & Security Logs',
    subtitle: 'Cross-tenant authentication, RBAC & provisioning audit trail',
    category: 'Navigation Desk',
    href: '/platform/audit',
    keywords: ['audit', 'security', 'logs', 'compliance'],
  },
];

export function getCommandsForRole(role?: string): CommandEntry[] {
  if (role === 'platform_super_admin') return PLATFORM_COMMANDS;
  if (role === 'teacher') return TEACHER_COMMANDS;
  if (role === 'parent') return PARENT_COMMANDS;
  if (role === 'student') return STUDENT_COMMANDS;
  return GLOBAL_COMMANDS;
}

export function filterCommands(query: string, commands: CommandEntry[] = GLOBAL_COMMANDS): CommandEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return commands.slice(0, 8);
  return commands.filter(
    (c) =>
      c.title.toLowerCase().includes(q) ||
      c.subtitle.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.keywords.some((kw) => kw.includes(q))
  );
}

function getCategoryIcon(entry: CommandEntry) {
  if (entry.id.includes('import')) return FileSpreadsheet;
  if (entry.id.includes('dispatch')) return Smartphone;
  if (entry.id.includes('fee')) return CreditCard;
  if (entry.id.includes('approval')) return CheckCircle2;
  if (entry.id.includes('transport') || entry.id.includes('bus')) return Bus;
  if (entry.id.includes('exam')) return Award;
  if (entry.id.includes('student')) return Users;
  if (entry.id.includes('staff')) return Briefcase;
  if (entry.id.includes('inventory')) return Boxes;
  if (entry.id.includes('holiday')) return Calendar;
  if (entry.id.includes('certificate')) return Award;
  if (entry.id.includes('homework')) return FileText;
  if (entry.id.includes('front-office')) return ShieldAlert;
  if (entry.id.includes('academics')) return BookOpen;
  if (entry.category === 'Campus Record') return GraduationCap;
  return LayoutDashboard;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  role?: string;
}

export function CommandPalette({ open, onClose, role }: CommandPaletteProps) {
  if (!open) return null;
  return <CommandPaletteDialog onClose={onClose} role={role} />;
}

function CommandPaletteDialog({ onClose, role }: { onClose: () => void; role?: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const roleCommands = useMemo(() => getCommandsForRole(role), [role]);
  const results = useMemo(() => filterCommands(query, roleCommands), [query, roleCommands]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const navigateTo = (entry: CommandEntry) => {
    onClose();
    router.push(entry.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      navigateTo(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
          <Search className="h-4 w-4 text-blue-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              role === 'platform_super_admin'
                ? 'Jump to tenants, SaaS plans, database health, or audit logs...'
                : role === 'parent'
                  ? 'Jump to fees, attendance, bus GPS, PTM slots, or report card...'
                  : role === 'teacher'
                    ? 'Jump to class attendance, marks entry, homework, or payslips...'
                    : role === 'student'
                      ? 'Jump to homework, timetable, results, library, or ID card...'
                      : 'Jump to any desk, student record, fee ledger, or action...'
            }
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
            aria-label="Close command palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 space-y-2">
              <p>No matching desks or records for &ldquo;{query}&rdquo;.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedIndex(0);
                  inputRef.current?.focus();
                }}
                className="inline-flex items-center px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            results.map((entry, idx) => {
              const Icon = getCategoryIcon(entry);
              const isSelected = idx === selectedIndex;

              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => navigateTo(entry)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50 text-blue-950' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{entry.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{entry.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {entry.category}
                    </span>
                    <ArrowRight className={`h-3.5 w-3.5 ${isSelected ? 'text-blue-600' : 'text-slate-300'}`} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-3">
            <span><kbd className="font-mono bg-white border border-slate-200 px-1 rounded">↑↓</kbd> Navigate</span>
            <span><kbd className="font-mono bg-white border border-slate-200 px-1 rounded">↵</kbd> Open</span>
            <span><kbd className="font-mono bg-white border border-slate-200 px-1 rounded">Esc</kbd> Dismiss</span>
          </div>
          <span className="font-semibold text-blue-600 capitalize">
            {role ? `${role.replace(/_/g, ' ')} Quick Command` : 'VidyaOS Quick Command'}
          </span>
        </div>
      </div>
    </div>
  );
}
