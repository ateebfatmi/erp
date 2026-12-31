import {
  MOCK_TENANT,
  MOCK_CAMPUSES,
  MOCK_ACADEMIC_SESSIONS,
  MOCK_CLASSES,
  MOCK_SECTIONS,
  MOCK_ENROLLMENTS,
  MOCK_EMPLOYEES,
  MOCK_ATTENDANCE,
  MOCK_FEE_ALLOCATIONS,
  MOCK_FEE_TRANSACTIONS,
  MOCK_EXAM_TERMS,
  MOCK_EXAM_SCHEDULES,
  MOCK_EXAM_MARKS,
  MOCK_TIMETABLE_SLOTS,
  MOCK_TRANSPORT_ROUTES,
  MOCK_LIBRARY_BOOKS,
} from './mock-data';
import {
  Tenant,
  Campus,
  AcademicSession,
  BoardAffiliation,
  ClassGrade,
  Section,
  StudentEnrollment,
  Employee,
  StudentAttendance,
  StudentFeeAllocation,
  FeeTransaction,
  ExamTerm,
  ExamSchedule,
  ExamMark,
  TimetableSlot,
  TransportRoute,
  LibraryBook,
} from './types';
import { createAdminSupabase } from './supabase';
import { loadPersistedDomain, savePersistedDomain } from './domain-persistence';
import {
  INITIAL_TC_REGISTRY,
  TransferCertificateRecord,
} from '@/modules/students/transfer-certificate';
import { LeaveRequest, processLeaveDecision } from '@/modules/attendance/leave';
import {
  INITIAL_SCHOOL_CIRCULARS,
  SchoolNotice,
  recordNoticeAcknowledgement,
} from '@/modules/communication/noticeboard';
import {
  GrievanceTicket,
  GrievanceMessage,
  INITIAL_GRIEVANCE_TICKETS,
  escalateTicketToPrincipal,
  resolveGrievanceTicket,
} from '@/modules/communication/grievance';
import { AdmissionLead, transitionLeadStatus } from '@/modules/admissions/crm';
import {
  PtmSlot,
  generatePtmSlots,
  bookPtmSlot,
  cancelPtmSlot,
} from '@/modules/academics/ptm';
import {
  INITIAL_STUDENT_CONSENTS,
  recordParentalConsent,
  type StudentConsentRecord,
} from '@/modules/communication/consent';
import {
  INITIAL_REQUISITIONS,
  createRequisition,
  updateRequisitionStatus,
  type DepartmentType,
  type IndentRequisition,
  type RequisitionPriority,
  type RequisitionStatus,
} from '@/modules/inventory/requisition';
import {
  INITIAL_STORE_CATALOG,
  INITIAL_STORE_ORDERS,
  createStoreReservation,
  markOrderCollected,
  type StoreItem,
  type StoreOrder,
  type UniformSize,
} from '@/modules/inventory/school-store';
import {
  calculateBmiAndCategory,
  evaluateInfirmaryTriage,
  type InfirmaryVisitRecord,
  type StudentHealthCard,
} from '@/modules/health/infirmary';
import {
  CANTEEN_MENU,
  INITIAL_CANTEEN_TRANSACTIONS,
  INITIAL_STUDENT_WALLET,
  processCanteenPurchase,
  rechargeWallet,
  type CanteenTransaction,
  type StudentCanteenWallet,
} from '@/modules/facilities/canteen';
import {
  INITIAL_FACILITY_BOOKINGS,
  createFacilityReservation,
  type FacilityReservation,
} from '@/modules/facilities/resource-booking';
import {
  INITIAL_CONCESSION_APPLICATIONS,
  createConcessionApplication,
  sanctionConcessionApplication,
  rejectConcessionApplication,
  type ConcessionType,
  type FeeConcessionApplication,
} from '@/modules/fees/concessions';
import {
  INITIAL_BEHAVIOR_RECORDS,
  type BehaviorRecord,
} from '@/modules/students/discipline';
import {
  INITIAL_CBSE_SYLLABUS,
  type LessonPlan,
  type SyllabusUnit,
} from '@/modules/academics/syllabus';
import {
  INITIAL_SAFETY_CHECKLIST,
  INITIAL_SAFETY_INCIDENTS,
  fileSafetyIncident,
  updateIncidentStatus,
  type IncidentSeverity,
  type SafetyAuditItem,
  type SafetyIncidentReport,
  type SafetyIncidentType,
} from '@/modules/security/pocso-safety';
import {
  INITIAL_TRANSPORT_ROUTES,
  addStopToRoute,
  type TransportRouteRecord,
} from '@/modules/transport/routes';
import {
  INITIAL_LOC_CANDIDATES,
  validateCandidateLOC,
  type LOCCandidate,
} from '@/modules/assessment/board-loc';
import {
  calculateOverdueFine,
  validateBorrowerEligibility,
  type BookLoan,
} from '@/modules/library/circulation';
import {
  analyzeStockHealth,
  type StockItem,
} from '@/modules/inventory/depreciation';
import {
  INITIAL_DISPATCH_RECORDS,
  issueCertificate as issueStudioDocument,
  revokeCertificate as revokeStudioDocument,
  type DocumentCategory,
  type IssuedCertificateRecord,
} from '@/modules/documents/dispatch';
import {
  INITIAL_HPC_RECORDS,
  finalizeHolisticProgressCard,
  type HolisticProgressCard,
} from '@/modules/assessment/holistic-progress';

export interface PortalInventoryPoResult {
  poNumber: string;
  orderQty: number;
  estCost: number;
  itemName: string;
  unit: string;
}

const INITIAL_INVENTORY_STOCKS: StockItem[] = [
  {
    id: 'STK-EXAM-01',
    name: 'A4 Examination Answer Booklets (16 Pages, Watermarked)',
    category: 'Exam Stationery',
    currentStock: 480,
    unit: 'booklets',
    avgDailyUsage: 120,
    leadTimeDays: 7,
    safetyStock: 300,
    maxStockLevel: 5000,
    unitCostRupees: 14,
  },
  {
    id: 'STK-LAB-04',
    name: 'Hydrochloric Acid HCl 35% Pure AR Grade',
    category: 'Chemistry Consumables',
    currentStock: 4,
    unit: 'litres',
    avgDailyUsage: 1.5,
    leadTimeDays: 4,
    safetyStock: 6,
    maxStockLevel: 30,
    unitCostRupees: 420,
  },
  {
    id: 'STK-IT-12',
    name: 'Cat6 Shielded Ethernet Patch Cords (3m)',
    category: 'Network Infrastructure',
    currentStock: 35,
    unit: 'cords',
    avgDailyUsage: 2,
    leadTimeDays: 5,
    safetyStock: 15,
    maxStockLevel: 100,
    unitCostRupees: 180,
  },
  {
    id: 'STK-MED-02',
    name: 'Infirmary Sterile Dressing & Bandage Kits',
    category: 'Health & Medical',
    currentStock: 65,
    unit: 'kits',
    avgDailyUsage: 3,
    leadTimeDays: 3,
    safetyStock: 20,
    maxStockLevel: 150,
    unitCostRupees: 95,
  },
];

export interface PortalCatalogBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  subject: string;
  rackLocation: string;
  totalCopies: number;
  availableCopies: number;
  recommendedFor: string;
}

export interface PortalLibraryState {
  loans: BookLoan[];
  catalog: PortalCatalogBook[];
}

const INITIAL_LIBRARY_LOANS: BookLoan[] = [
  {
    id: 'loan-1',
    bookId: 'book-01',
    bookTitle: 'Concepts of Physics (Vol 1) - H.C. Verma',
    accessionNumber: 'ACC/PHY/2026/089',
    borrowerId: 'stu-01',
    borrowerName: 'Aarav Mehta',
    borrowerType: 'student',
    borrowerCode: 'DPGA/2021/1042',
    issueDate: '2026-11-05',
    dueDate: '2026-11-19',
    status: 'overdue',
    fineAmount: 20,
    finePaid: false,
  },
  {
    id: 'loan-2',
    bookId: 'book-02',
    bookTitle: 'Mathematics for Class 10 - R.D. Sharma',
    accessionNumber: 'ACC/MTH/2026/044',
    borrowerId: 'stu-02',
    borrowerName: 'Diya Kapoor',
    borrowerType: 'student',
    borrowerCode: 'DPGA/2021/1055',
    issueDate: '2026-11-14',
    dueDate: '2026-11-28',
    status: 'active',
    fineAmount: 0,
    finePaid: false,
  },
  {
    id: 'loan-3',
    bookId: 'book-03',
    bookTitle: 'NCERT Exemplar Problems - Science Class 10',
    accessionNumber: 'ACC/SCI/2026/112',
    borrowerId: 'emp-002',
    borrowerName: 'Mrs. Sunita Deshmukh',
    borrowerType: 'staff',
    borrowerCode: 'DPGA-T02',
    issueDate: '2026-11-10',
    dueDate: '2026-12-10',
    status: 'active',
    fineAmount: 0,
    finePaid: false,
  },
  {
    id: 'loan-4',
    bookId: 'book-04',
    bookTitle: 'NCERT Exemplar Problems - Mathematics Class 10',
    accessionNumber: 'ACC/MTH/2026/112',
    borrowerId: 'stu-01',
    borrowerName: 'Aarav Mehta',
    borrowerType: 'student',
    borrowerCode: 'DPGA/2021/1042',
    issueDate: '2026-11-18',
    dueDate: '2026-12-02',
    status: 'active',
    fineAmount: 0,
    finePaid: false,
  },
];

const INITIAL_LIBRARY_CATALOG: PortalCatalogBook[] = [
  {
    id: 'cat-1',
    isbn: '978-8177091878',
    title: 'Concepts of Physics (Vol 1)',
    author: 'Dr. H.C. Verma',
    subject: 'Physics',
    rackLocation: 'Rack 3-B',
    totalCopies: 8,
    availableCopies: 3,
    recommendedFor: 'Class 10 & 11 Science Stream',
  },
  {
    id: 'cat-2',
    isbn: '978-9352744046',
    title: 'Mathematics for Class 10 (CBSE Guide)',
    author: 'Dr. R.D. Sharma',
    subject: 'Mathematics',
    rackLocation: 'Rack 2-A',
    totalCopies: 12,
    availableCopies: 5,
    recommendedFor: 'Board Exam Preparation',
  },
  {
    id: 'cat-3',
    isbn: '978-9387410053',
    title: 'Computer Science with Python',
    author: 'Sumita Arora',
    subject: 'Computer Science',
    rackLocation: 'Rack 5-C',
    totalCopies: 6,
    availableCopies: 2,
    recommendedFor: 'CBSE AI & CS Curriculum',
  },
  {
    id: 'cat-4',
    isbn: '978-8121924986',
    title: 'Science for Class 10 (Chemistry Part 2)',
    author: 'Lakhmir Singh & Manjit Kaur',
    subject: 'Chemistry',
    rackLocation: 'Rack 3-A',
    totalCopies: 10,
    availableCopies: 0,
    recommendedFor: 'Class 10 Board Core Concept',
  },
  {
    id: 'cat-5',
    isbn: '978-0143424123',
    title: 'Wings of Fire: An Autobiography',
    author: 'Dr. A.P.J. Abdul Kalam',
    subject: 'Literature / Biography',
    rackLocation: 'Rack 1-D',
    totalCopies: 5,
    availableCopies: 4,
    recommendedFor: 'General Student Inspiration',
  },
  {
    id: 'cat-6',
    isbn: '978-9350942512',
    title: 'India and the Contemporary World - II (History)',
    author: 'NCERT Editorial Board',
    subject: 'Social Science',
    rackLocation: 'Rack 4-A',
    totalCopies: 15,
    availableCopies: 7,
    recommendedFor: 'CBSE Term Syllabus',
  },
];
import {
  createVisitorPass,
  issueStudentEarlyGatepass,
  confirmStudentExit,
  type ExitReason,
  type StudentEarlyGatepass,
  type VisitorPass,
  type VisitorType,
} from '@/modules/security/gatepass';
import {
  initiateNoDuesApplication,
  updateDepartmentClearance,
  type DepartmentKey,
  type StudentClearanceRecord,
} from '@/modules/students/no-dues';
import {
  INITIAL_STAFF_ATTENDANCE_LOGS,
  processStaffPunch,
  type StaffAttendanceRecord,
  type TerminalType,
} from '@/modules/staff/biometric-attendance';
import {
  INITIAL_CPD_RECORDS,
  logCpdTraining,
  verifyCpdTraining,
  type CpdAgencyType,
  type CpdTheme,
  type CpdTrainingRecord,
} from '@/modules/staff/cpd';
import {
  INITIAL_HOSTEL_WINGS,
  INITIAL_DORM_ROOMS,
  INITIAL_NIGHT_ROLL_CALL,
  canAllotBedInRoom,
  type DormRoom,
  type HostelWing,
  type NightRollCallRecord,
} from '@/modules/facilities/hostel';
import {
  INITIAL_QUESTION_BANK,
  type BankQuestion,
  type CognitiveLevel,
  type QuestionType,
} from '@/modules/assessment/question-bank';
import {
  evaluateCbtSubmission,
  SAMPLE_CBSE_EXAM,
  type CbtEvaluationResult,
} from '@/modules/assessment/cbt-engine';
import {
  INITIAL_DISPATCH_LOGS,
  triggerAutomatedBatch,
  type DispatchChannel,
  type DispatchRecord,
  type DispatchTriggerType,
} from '@/modules/communication/automated-dispatch';
import {
  processGatePunch,
  type HardwarePunchEvent,
} from '@/modules/attendance/rfid-gate';
import type { SessionRolloverSummary } from '@/modules/academics/promotion';
import {
  validateSubdomainSlug,
  type SaaSPlanTier,
  type TenantAccount,
} from '@/modules/platform/tenant-management';
import {
  INITIAL_CWSN_PROFILES,
  updateIepGoal,
  type CwsnStudentProfile,
  type IepGoalStatus,
} from '@/modules/academics/cwsn-iep';
import {
  INITIAL_SCHOOL_HOLIDAYS,
  type SchoolHoliday,
} from '@/modules/holidays/catalog';
import {
  INITIAL_EBSB_ACTIVITIES,
  INITIAL_STUDENT_BHASHA_LOGS,
  calculateBhashaBadge,
  type EBSBActivity,
  type StudentLanguageProgress,
} from '@/modules/activities/ebsb';
import {
  INITIAL_SAHODAYA_EVENTS,
  POSITION_POINTS,
  type SahodayaEvent,
  type NOCStatus,
} from '@/modules/activities/sahodaya';
import {
  INITIAL_RESOURCE_BOOKINGS,
  INITIAL_PREBOARD_MODERATIONS,
  INITIAL_PEER_OBSERVATIONS,
  type SharedResourceBooking,
  type PreBoardModeration,
  type TeacherPeerObservation,
} from '@/modules/academics/hubs-of-learning';
import {
  INITIAL_ALUMNI_ROSTER,
  INITIAL_TRANSCRIPT_REQUESTS,
  INITIAL_MENTORSHIP_SESSIONS,
  createMentorshipRequest,
  updateMentorshipStatus,
  type AlumniProfile,
  type MentorshipSessionRequest,
  type TranscriptRequest,
} from '@/modules/students/alumni';
import {
  INITIAL_EQUIPMENT,
  INITIAL_THERAPY_SESSIONS,
  toggleEquipmentAssignment,
  type SensoryEquipment,
  type TherapySessionLog,
} from '@/modules/academics/inclusive-resource-room';
import {
  INITIAL_CERTIFICATES,
  INITIAL_FIRE_EQUIPMENT,
  INITIAL_MOCK_DRILLS,
  evaluateCertificateStatus,
  type EvacuationMockDrill,
  type FireSafetyEquipment,
  type StatutorySafetyCertificate,
} from '@/modules/security/disaster-management';
import {
  INITIAL_FLEET_RECORDS,
  INITIAL_FUEL_LOGS,
  INITIAL_SERVICE_CARDS,
  type FleetJobCard,
  type FuelLogEntry,
  type VehicleComplianceRecord,
} from '@/modules/transport/maintenance';
import {
  INITIAL_BAGLESS_SESSIONS,
  INITIAL_STUDENT_SKILL_LOGS,
  calculateStudentVocationalRubric,
  generateVocationalCertificateCode,
  type BaglessDaySession,
  type StudentSkillLog,
} from '@/modules/academics/bagless-days';
import {
  INITIAL_ATL_INVENTORY,
  INITIAL_ATL_PROJECTS,
  INITIAL_MOC_SESSIONS,
  updateProjectStage,
  type AtlEquipmentItem,
  type AtlProject,
  type MentorOfChangeSession,
  type PrototypeStage,
} from '@/modules/academics/atal-tinkering-lab';
import {
  INITIAL_TRANSPORT_ALERTS,
  createDelayBroadcast,
  evaluateGeofenceProximity,
  evaluateSpeedCompliance,
  type DelayReason,
  type TransportAlert,
} from '@/modules/transport/delay-broadcast';
import {
  INITIAL_FUEL_LOGS as INITIAL_TRIP_FUEL_LOGS,
  INITIAL_TRIP_SHEETS,
  concludeTripSheet,
  dispatchTripSheet,
  logFuelRefill,
  type FuelRefillLog,
  type TransportTripSheet,
  type TripShift,
} from '@/modules/transport/trip-sheets';
import {
  INITIAL_COUNSELING_STUDENTS,
  type CounselingSession,
  type EntranceMockScore,
  type RIASECDimension,
  type StudentCounselingProfile,
  type UniversityApplication,
} from '@/modules/academics/career-counseling';
import {
  INITIAL_COUNCIL_CANDIDATES,
  INITIAL_STUDENT_BALLOTS,
  castCouncilVote,
  type CouncilCandidate,
  type CouncilPost,
  type StudentBallotCast,
} from '@/modules/activities/student-council';
import {
  INITIAL_RACE_HEATS,
  INITIAL_SPORTS_TALLIES,
  recordHeatResults,
  type RaceHeat,
} from '@/modules/activities/sports-meet';
import {
  INITIAL_RTE_APPLICANTS,
  runRteDrawOfLots,
  verifyRteApplicant,
  type RteApplicant,
} from '@/modules/admissions/rte-quota';
import {
  INITIAL_LESSON_PLANS as INITIAL_NEP_LESSON_PLANS,
  reviewLessonPlan as reviewNepLessonPlanEngine,
  type LessonPlan as NepLessonPlan,
} from '@/modules/academics/lesson-plan';
import {
  INITIAL_ANONYMOUS_QUERIES,
  INITIAL_PEER_EDUCATORS,
  INITIAL_WELLNESS_SESSIONS,
  type AnonymousQueryBoxItem,
  type PeerEducator,
  type WellnessSession,
} from '@/modules/health/wellness-programme';

export interface PortalShwpWellnessState {
  sessions: WellnessSession[];
  educators: PeerEducator[];
  queries: AnonymousQueryBoxItem[];
}

export interface PortalStudentCouncilState {
  candidates: CouncilCandidate[];
  ballots: StudentBallotCast[];
}

export interface PortalSportsMeetState {
  heats: RaceHeat[];
  tallies: Record<HouseName, { gold: number; silver: number; bronze: number; points: number }>;
}

export interface PortalTransportTripsState {
  trips: TransportTripSheet[];
  fuelLogs: FuelRefillLog[];
  alerts: TransportAlert[];
}

export interface PortalBaglessDaysState {
  sessions: BaglessDaySession[];
  skillLogs: StudentSkillLog[];
}

export interface PortalAtlState {
  inventory: AtlEquipmentItem[];
  projects: AtlProject[];
  mocSessions: MentorOfChangeSession[];
}

export interface PortalDisasterState {
  certificates: StatutorySafetyCertificate[];
  equipment: FireSafetyEquipment[];
  drills: EvacuationMockDrill[];
}

export interface PortalFleetMaintenanceState {
  vehicles: VehicleComplianceRecord[];
  fuelLogs: FuelLogEntry[];
  jobCards: FleetJobCard[];
}

export interface PortalAlumniWorkspace {
  alumni: AlumniProfile[];
  transcriptRequests: TranscriptRequest[];
}

export interface PortalResourceRoomState {
  equipment: SensoryEquipment[];
  sessions: TherapySessionLog[];
}
import {
  INITIAL_ACADEMIC_EVENTS,
  type CalendarEvent,
} from '@/modules/academics/academic-calendar';
import type { RouteStop } from '@/modules/transport/telematics';
import {
  INITIAL_DIARY_ENTRIES,
  verifyWeeklyDiaryBatch,
  type TeacherDiaryEntry,
} from '@/modules/academics/teacher-diary';
import {
  INITIAL_HOUSE_EVENTS,
  INITIAL_MEDAL_TALLIES,
  recordEventResult,
  type HouseEvent,
  type HouseName,
} from '@/modules/activities/house-system';
import {
  FACULTY_ROSTER,
  MOCK_TIMETABLE_SLOTS as MOCK_SUBSTITUTION_SLOTS,
  generateAutomatedSubstitutions,
  type FacultyLeaveApplication,
  type SubstitutionOrder,
} from '@/modules/academics/substitution';

export interface PortalSubstitutionState {
  leaves: FacultyLeaveApplication[];
  substitutions: SubstitutionOrder[];
}

export interface PortalHouseChampionshipState {
  events: HouseEvent[];
  tallies: Record<HouseName, { gold: number; silver: number; bronze: number }>;
}

export interface PortalBusTelemetryState {
  routeName: string;
  vehicleNumber: string;
  driverName: string;
  driverPhone: string;
  currentStopIndex: number;
  speed: number;
  fuel: number;
  stops: RouteStop[];
  lastDispatchAt?: string | null;
}

const INITIAL_BUS_STOPS: RouteStop[] = [
  {
    id: 'stop-1',
    name: 'Rohini Sector 14 (Origin Depo)',
    scheduledTime: '07:15 AM',
    location: { latitude: 28.7165, longitude: 77.1235 },
    studentsCount: 6,
    status: 'passed',
    actualArrival: '07:16 AM',
  },
  {
    id: 'stop-2',
    name: 'Pitampura Metro Gate 1',
    scheduledTime: '07:35 AM',
    location: { latitude: 28.6989, longitude: 77.1418 },
    studentsCount: 8,
    status: 'passed',
    actualArrival: '07:34 AM',
  },
  {
    id: 'stop-3',
    name: 'Dhaula Kuan Enclave Bus Bay',
    scheduledTime: '07:55 AM',
    location: { latitude: 28.5921, longitude: 77.1615 },
    studentsCount: 7,
    status: 'passed',
    actualArrival: '07:56 AM',
  },
  {
    id: 'stop-4',
    name: 'Munirka Metro Gate 2',
    scheduledTime: '08:08 AM',
    location: { latitude: 28.5583, longitude: 77.1742 },
    studentsCount: 5,
    status: 'current',
  },
  {
    id: 'stop-5',
    name: 'Vasant Vihar Priya Cinema',
    scheduledTime: '08:16 AM',
    location: { latitude: 28.5612, longitude: 77.1598 },
    studentsCount: 4,
    status: 'upcoming',
  },
  {
    id: 'stop-6',
    name: 'Delhi Public Global Academy (Main Gate)',
    scheduledTime: '08:25 AM',
    location: { latitude: 28.5283, longitude: 77.1528 },
    studentsCount: 0,
    status: 'upcoming',
  },
];

export interface PortalEbsbState {
  activities: EBSBActivity[];
  studentLogs: StudentLanguageProgress[];
}

export interface PortalHubsState {
  bookings: SharedResourceBooking[];
  moderations: PreBoardModeration[];
  observations: TeacherPeerObservation[];
}

export interface PortalApprovalTask {
  id: string;
  module: 'leave' | 'fee_concession' | 'indent' | 'transfer_certificate';
  title: string;
  applicantName: string;
  applicantRole: string;
  department: string;
  requestDate: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  summary: string;
  amountOrDays?: string;
  currentStep: number;
  totalSteps: number;
  status: 'pending' | 'approved' | 'rejected';
  decisionRemarks?: string;
  decidedAt?: string;
}

export interface PortalSchoolSettings {
  schoolName: string;
  affiliation: string;
  affiliationNo: string;
  schoolCode: string;
  email: string;
  phone: string;
  address: string;
  principalName: string;
  motto: string;
  lastRolloverSummary?: SessionRolloverSummary | null;
}

export interface PortalHomeworkRecord {
  id: string;
  tenant_id: string;
  title: string;
  class_name: string;
  subject: string;
  subject_code: string;
  teacher_name: string;
  assigned_date: string;
  due_date: string;
  max_marks: number;
  description: string;
  status: 'active' | 'closed';
  total_students: number;
  submitted_count: number;
  evaluated_count: number;
  submissions_by_enrollment: Record<
    string,
    {
      status: 'pending' | 'submitted' | 'evaluated';
      submitted_at?: string;
      notes?: string;
      marks_obtained?: number;
      feedback?: string;
    }
  >;
}

export interface PortalIssuedCertificate {
  id: string;
  certNumber: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  certificateType:
    | 'Bonafide'
    | 'Character & Conduct'
    | 'Sports Achievement'
    | 'Fee Paid Certificate'
    | 'Merit Certificate';
  issueDate: string;
  issuedBy: string;
  status: 'valid' | 'revoked';
}

export interface PortalCertificateRequest {
  id: string;
  requestRef: string;
  enrollmentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  type: string;
  purpose: string;
  urgency: 'Normal (3-5 Days)' | 'Urgent (24 Hours)';
  requestedDate: string;
  status: 'Pending Admin Review' | 'Processing & Signing' | 'Ready for Collection';
  remarks?: string;
}

// Operational repository with live Supabase client & intelligent fallback
class ErpRepository {
  private tenants: Tenant[] = [MOCK_TENANT];
  private campuses: Campus[] = [...MOCK_CAMPUSES];
  private sessions: AcademicSession[] = [...MOCK_ACADEMIC_SESSIONS];
  private classes: ClassGrade[] = [...MOCK_CLASSES];
  private sections: Section[] = [...MOCK_SECTIONS];
  private enrollments: StudentEnrollment[] = [...MOCK_ENROLLMENTS];
  private employees: Employee[] = [...MOCK_EMPLOYEES];
  private attendance: StudentAttendance[] = [...MOCK_ATTENDANCE];
  private feeAllocations: StudentFeeAllocation[] = [...MOCK_FEE_ALLOCATIONS];
  private feeTransactions: FeeTransaction[] = [...MOCK_FEE_TRANSACTIONS];
  private examTerms: ExamTerm[] = [...MOCK_EXAM_TERMS];
  private examSchedules: ExamSchedule[] = [...MOCK_EXAM_SCHEDULES];
  private examMarks: ExamMark[] = [...MOCK_EXAM_MARKS];
  private timetableSlots: TimetableSlot[] = [...MOCK_TIMETABLE_SLOTS];
  private transportRoutes: TransportRoute[] = [...MOCK_TRANSPORT_ROUTES];
  private libraryBooks: LibraryBook[] = [...MOCK_LIBRARY_BOOKS];
  private transferCertificatesByTenant = new Map<string, TransferCertificateRecord[]>();
  private leaveRequestsByTenant = new Map<string, LeaveRequest[]>();
  private schoolNoticesByTenant = new Map<string, SchoolNotice[]>();
  private acknowledgedNoticesByTenant = new Map<string, Record<string, string[]>>();
  private admissionLeadsByTenant = new Map<string, AdmissionLead[]>();
  private issuedCertificatesByTenant = new Map<string, PortalIssuedCertificate[]>();
  private certificateRequestsByTenant = new Map<string, PortalCertificateRequest[]>();
  private grievanceTicketsByTenant = new Map<string, GrievanceTicket[]>();
  private homeworkAssignmentsByTenant = new Map<string, PortalHomeworkRecord[]>();
  private ptmSlotsByTenant = new Map<string, PtmSlot[]>();
  private consentRecordsByTenant = new Map<string, StudentConsentRecord[]>();
  private requisitionsByTenant = new Map<string, IndentRequisition[]>();
  private storeCatalogByTenant = new Map<string, StoreItem[]>();
  private storeOrdersByTenant = new Map<string, StoreOrder[]>();
  private healthCardsByTenant = new Map<string, StudentHealthCard[]>();
  private infirmaryVisitsByTenant = new Map<string, InfirmaryVisitRecord[]>();
  private medicalExemptionsByTenant = new Map<
    string,
    Array<{ id: string; studentId: string; studentName: string; reason: string; duration: string; type: string; submittedAt: string }>
  >();
  private canteenWalletsByTenant = new Map<string, Record<string, StudentCanteenWallet>>();
  private canteenTransactionsByTenant = new Map<string, CanteenTransaction[]>();
  private facilityBookingsByTenant = new Map<string, FacilityReservation[]>();
  private concessionsByTenant = new Map<string, FeeConcessionApplication[]>();
  private behaviorRecordsByTenant = new Map<string, BehaviorRecord[]>();
  private approvalTasksByTenant = new Map<string, PortalApprovalTask[]>();
  private syllabusUnitsByTenant = new Map<string, SyllabusUnit[]>();
  private lessonPlansByTenant = new Map<string, LessonPlan[]>();
  private safetyIncidentsByTenant = new Map<string, SafetyIncidentReport[]>();
  private visitorPassesByTenant = new Map<string, VisitorPass[]>();
  private earlyGatepassesByTenant = new Map<string, StudentEarlyGatepass[]>();
  private noDuesClearancesByTenant = new Map<string, StudentClearanceRecord[]>();
  private staffAttendanceByTenant = new Map<string, StaffAttendanceRecord[]>();
  private cpdRecordsByTenant = new Map<string, CpdTrainingRecord[]>();
  private hostelWingsByTenant = new Map<string, HostelWing[]>();
  private dormRoomsByTenant = new Map<string, DormRoom[]>();
  private nightRollCallByTenant = new Map<string, NightRollCallRecord[]>();
  private questionBankByTenant = new Map<string, BankQuestion[]>();
  private cbtAttemptsByTenant = new Map<string, Record<string, CbtEvaluationResult>>();
  private dispatchLogsByTenant = new Map<string, DispatchRecord[]>();
  private homeworkSignOffsByTenant = new Map<
    string,
    Record<string, { signedAt: string | null; acknowledgedIds: string[] }>
  >();
  private schoolSettingsByTenant = new Map<string, PortalSchoolSettings>();
  private rfidPunchesByTenant = new Map<string, HardwarePunchEvent[]>();
  private provisionedTenantsByRegistry = new Map<string, TenantAccount[]>();
  private demoConsultationsByPlatform = new Map<
    string,
    Array<{
      id: string;
      contactName: string;
      officialEmail: string;
      phone: string;
      institutionCity: string;
      requestedAt: string;
    }>
  >();
  private cwsnProfilesByTenant = new Map<string, CwsnStudentProfile[]>();
  private schoolHolidaysByTenant = new Map<string, SchoolHoliday[]>();
  private ebsbStateByTenant = new Map<string, PortalEbsbState>();
  private sahodayaEventsByTenant = new Map<string, SahodayaEvent[]>();
  private hubsStateByTenant = new Map<string, PortalHubsState>();
  private alumniSessionsByTenant = new Map<string, MentorshipSessionRequest[]>();
  private calendarEventsByTenant = new Map<string, CalendarEvent[]>();
  private busTelemetryByTenant = new Map<string, PortalBusTelemetryState>();
  private teacherDiaryByTenant = new Map<string, TeacherDiaryEntry[]>();
  private houseChampionshipByTenant = new Map<string, PortalHouseChampionshipState>();
  private substitutionStateByTenant = new Map<string, PortalSubstitutionState>();
  private alumniWorkspaceByTenant = new Map<string, PortalAlumniWorkspace>();
  private resourceRoomByTenant = new Map<string, PortalResourceRoomState>();
  private disasterStateByTenant = new Map<string, PortalDisasterState>();
  private fleetMaintenanceByTenant = new Map<string, PortalFleetMaintenanceState>();
  private baglessDaysByTenant = new Map<string, PortalBaglessDaysState>();
  private atlStateByTenant = new Map<string, PortalAtlState>();
  private transportTripsByTenant = new Map<string, PortalTransportTripsState>();
  private careerProfilesByTenant = new Map<string, StudentCounselingProfile[]>();
  private studentCouncilByTenant = new Map<string, PortalStudentCouncilState>();
  private sportsMeetByTenant = new Map<string, PortalSportsMeetState>();
  private rteApplicantsByTenant = new Map<string, RteApplicant[]>();
  private nepLessonPlansByTenant = new Map<string, NepLessonPlan[]>();
  private shwpWellnessByTenant = new Map<string, PortalShwpWellnessState>();
  private transportRoutesByTenant = new Map<string, TransportRouteRecord[]>();
  private safetyAuditByTenant = new Map<string, SafetyAuditItem[]>();
  private boardLocCandidatesByTenant = new Map<string, LOCCandidate[]>();
  private libraryCirculationByTenant = new Map<string, PortalLibraryState>();
  private inventoryStocksByTenant = new Map<string, StockItem[]>();
  private documentDispatchByTenant = new Map<string, IssuedCertificateRecord[]>();
  private holisticProgressByTenant = new Map<string, Record<string, HolisticProgressCard>>();

  private async hydrateDomain<T>(
    map: Map<string, T>,
    tenantId: string,
    domainKey: string,
    seed: () => NoInfer<T>
  ): Promise<T> {
    let value = map.get(tenantId);
    if (value === undefined) {
      const persisted = await loadPersistedDomain<T>(tenantId, domainKey);
      value = persisted !== null ? persisted : seed();
      map.set(tenantId, value);
    }
    return value;
  }

  private async commitDomain<T>(
    map: Map<string, T>,
    tenantId: string,
    domainKey: string,
    value: T
  ): Promise<void> {
    map.set(tenantId, value);
    await savePersistedDomain(tenantId, domainKey, value);
  }

  /**
   * Clears in-memory tenant domain caches inside tests so cold-start DB hydration can be verified.
   */
  clearMemoryCacheForTests(): void {
    if (process.env.NODE_ENV !== 'test' && process.env.VITEST !== 'true') {
      throw new Error('clearMemoryCacheForTests is restricted to automated test runs.');
    }
    [
      this.ptmSlotsByTenant,
      this.consentRecordsByTenant,
      this.requisitionsByTenant,
      this.storeCatalogByTenant,
      this.storeOrdersByTenant,
      this.healthCardsByTenant,
      this.infirmaryVisitsByTenant,
      this.medicalExemptionsByTenant,
      this.canteenWalletsByTenant,
      this.canteenTransactionsByTenant,
      this.facilityBookingsByTenant,
      this.concessionsByTenant,
      this.behaviorRecordsByTenant,
      this.approvalTasksByTenant,
      this.syllabusUnitsByTenant,
      this.lessonPlansByTenant,
      this.safetyIncidentsByTenant,
      this.visitorPassesByTenant,
      this.earlyGatepassesByTenant,
      this.noDuesClearancesByTenant,
      this.staffAttendanceByTenant,
      this.cpdRecordsByTenant,
      this.hostelWingsByTenant,
      this.dormRoomsByTenant,
      this.nightRollCallByTenant,
      this.questionBankByTenant,
      this.cbtAttemptsByTenant,
      this.dispatchLogsByTenant,
      this.homeworkSignOffsByTenant,
      this.schoolSettingsByTenant,
      this.rfidPunchesByTenant,
      this.provisionedTenantsByRegistry,
      this.demoConsultationsByPlatform,
      this.cwsnProfilesByTenant,
      this.schoolHolidaysByTenant,
      this.ebsbStateByTenant,
      this.sahodayaEventsByTenant,
      this.hubsStateByTenant,
      this.alumniSessionsByTenant,
      this.calendarEventsByTenant,
      this.busTelemetryByTenant,
      this.teacherDiaryByTenant,
      this.houseChampionshipByTenant,
      this.substitutionStateByTenant,
      this.alumniWorkspaceByTenant,
      this.resourceRoomByTenant,
      this.disasterStateByTenant,
      this.fleetMaintenanceByTenant,
      this.baglessDaysByTenant,
      this.atlStateByTenant,
      this.transportTripsByTenant,
      this.careerProfilesByTenant,
      this.studentCouncilByTenant,
      this.sportsMeetByTenant,
      this.rteApplicantsByTenant,
      this.nepLessonPlansByTenant,
      this.shwpWellnessByTenant,
      this.transportRoutesByTenant,
      this.safetyAuditByTenant,
      this.boardLocCandidatesByTenant,
      this.libraryCirculationByTenant,
      this.inventoryStocksByTenant,
      this.documentDispatchByTenant,
      this.holisticProgressByTenant,
      this.transferCertificatesByTenant,
      this.leaveRequestsByTenant,
      this.schoolNoticesByTenant,
      this.acknowledgedNoticesByTenant,
      this.admissionLeadsByTenant,
      this.issuedCertificatesByTenant,
      this.certificateRequestsByTenant,
      this.grievanceTicketsByTenant,
      this.homeworkAssignmentsByTenant,
    ].forEach((m) => m.clear());
  }

  private async ensureHealthState(tenantId: string): Promise<{
    cards: StudentHealthCard[];
    visits: InfirmaryVisitRecord[];
  }> {
    const cards = await this.hydrateDomain(
      this.healthCardsByTenant,
      tenantId,
      'health_cards',
      (): StudentHealthCard[] => [
        {
          studentId: 'enr-aarav',
          studentName: 'Aarav Sharma',
          admissionNo: 'DPGA/2021/1042',
          gradeSection: 'Class 10-A',
          gender: 'MALE',
          dob: '2010-04-14',
          bloodGroup: 'O+',
          heightCm: 165,
          weightKg: 55,
          bmi: 20.2,
          bmiCategory: 'HEALTHY_WEIGHT',
          visionLeft: '6/6',
          visionRight: '6/6',
          wearsGlasses: false,
          dentalHygiene: 'NORMAL',
          chronicConditions: ['Mild Seasonal Allergic Rhinitis'],
          regularMedications: 'None during school hours',
          emergencyContact: { name: 'Rajesh Sharma (Father)', relationship: 'Father', phone: '+91 98110 12345' },
          lastCheckedDate: '2026-10-15',
        },
        {
          studentId: 'enr-ananya',
          studentName: 'Ananya Deshmukh',
          admissionNo: 'DPGA/2021/1043',
          gradeSection: 'Class 10-A',
          gender: 'FEMALE',
          dob: '2010-08-20',
          bloodGroup: 'B+',
          heightCm: 158,
          weightKg: 48,
          bmi: 19.2,
          bmiCategory: 'HEALTHY_WEIGHT',
          visionLeft: '6/9',
          visionRight: '6/9',
          wearsGlasses: true,
          dentalHygiene: 'NORMAL',
          chronicConditions: ['Dust Allergy'],
          regularMedications: 'Cetirizine PRN',
          emergencyContact: { name: 'Dr. Sunita Deshmukh', relationship: 'Mother', phone: '+91 98220 54321' },
          lastCheckedDate: '2026-10-15',
        },
        {
          studentId: 'enr-rohan',
          studentName: 'Rohan Mehra',
          admissionNo: 'DPGA/2021/1045',
          gradeSection: 'Class 10-A',
          gender: 'MALE',
          dob: '2010-02-14',
          bloodGroup: 'AB+',
          heightCm: 170,
          weightKg: 52,
          bmi: 18.0,
          bmiCategory: 'UNDERWEIGHT',
          visionLeft: '6/6',
          visionRight: '6/6',
          wearsGlasses: false,
          dentalHygiene: 'NORMAL',
          chronicConditions: ['Asthma (Mild Exercise-Induced)'],
          regularMedications: 'Salbutamol inhaler SOS',
          emergencyContact: { name: 'Vikram Mehra (Father)', relationship: 'Father', phone: '+91 98223 45678' },
          lastCheckedDate: '2026-10-15',
        },
      ]
    );

    const visits = await this.hydrateDomain(
      this.infirmaryVisitsByTenant,
      tenantId,
      'infirmary_visits',
      (): InfirmaryVisitRecord[] => [
        {
          visitId: 'OPD-2026-089',
          studentId: 'enr-rohan',
          studentName: 'Rohan Mehra',
          gradeSection: 'Class 10-A',
          timestamp: '2026-11-25T10:15:00+05:30',
          chiefComplaint: 'Mild wheezing after 800m sprint in PE period',
          temperatureF: 98.6,
          pulseRateBpm: 88,
          triageLevel: 'MODERATE_OBSERVATION',
          firstAidGiven: 'Salbutamol inhaler 2 puffs administered, 30 mins rest in Bed #2',
          attendingNurse: 'Nurse Sarojini Devi (RN)',
          bedAssigned: 'Infirmary Bed #2',
          parentNotified: true,
          status: 'UNDER_OBSERVATION',
          dischargeNotes: 'Resting comfortably; vital signs stable.',
        },
        {
          visitId: 'OPD-2026-088',
          studentId: 'enr-ananya',
          studentName: 'Ananya Deshmukh',
          gradeSection: 'Class 10-A',
          timestamp: '2026-11-25T09:05:00+05:30',
          chiefComplaint: 'Throbbing frontal headache during math class',
          temperatureF: 98.4,
          pulseRateBpm: 76,
          triageLevel: 'ROUTINE',
          firstAidGiven: 'Paracetamol 250mg oral, glass of electrolyte water, 20 min rest',
          attendingNurse: 'Nurse Sarojini Devi (RN)',
          parentNotified: false,
          status: 'DISCHARGED_TO_CLASS',
          dischargeNotes: 'Headache subsided; resumed classroom lectures.',
        },
        {
          visitId: 'OPD-2026-087',
          studentId: 'enr-aarav',
          studentName: 'Aarav Sharma',
          gradeSection: 'Class 10-A',
          timestamp: '2026-11-12T11:30:00+05:30',
          chiefComplaint: 'Mild headache and eye strain after computer science lab',
          temperatureF: 98.6,
          pulseRateBpm: 76,
          triageLevel: 'ROUTINE',
          firstAidGiven: 'Hydration administered (500ml oral rehydration), 25 min quiet rest in Infirmary Bay 2',
          attendingNurse: 'Sister Rekha (RN)',
          bedAssigned: 'Bed 2',
          parentNotified: false,
          status: 'DISCHARGED_TO_CLASS',
          dischargeNotes: 'Student felt relieved after rest and hydration; resumed Period 6.',
        },
      ]
    );

    return { cards, visits };
  }

  private async ensurePtmSlots(tenantId: string): Promise<PtmSlot[]> {
    return this.hydrateDomain(this.ptmSlotsByTenant, tenantId, 'ptm_slots', () => {
      const list = generatePtmSlots('2026-12-12', 9, 13, 15, 'Mrs. Sunita Deshmukh');
      if (list[1]) {
        list[1] = {
          ...list[1],
          isBooked: true,
          bookedByStudentId: 'enr-ananya',
          bookedByStudentName: 'Ananya Deshmukh',
          bookedByParentName: 'Dr. Sunita Deshmukh',
          studentRollNo: '01',
          discussionNotes: 'Discussion on advanced calculus questions',
        };
      }
      if (list[3]) {
        list[3] = {
          ...list[3],
          isBooked: true,
          bookedByStudentId: 'enr-rohan',
          bookedByStudentName: 'Rohan Mehra',
          bookedByParentName: 'Rajesh Mehra',
          studentRollNo: '02',
          discussionNotes: 'Reviewing attendance & Olympiad preparation',
        };
      }
      return list;
    });
  }

  private async ensureHomeworkAssignments(tenantId: string): Promise<PortalHomeworkRecord[]> {
    return this.hydrateDomain(
      this.homeworkAssignmentsByTenant,
      tenantId,
      'homework_assignments',
      (): PortalHomeworkRecord[] =>
        tenantId === MOCK_TENANT.id
          ? [
              {
                id: 'hw-1',
                tenant_id: MOCK_TENANT.id,
                title: 'Ray Optics & Refraction Numerical Problems',
                class_name: 'Class 10 - Section A',
                subject: 'Physics',
                subject_code: '086',
                teacher_name: 'Dr. Rajeshwar Sharma',
                assigned_date: '2026-11-25',
                due_date: '2026-11-28',
                max_marks: 20,
                description:
                  'Solve NCERT Chapter 10 exercises 10.1 to 10.8 with ray diagrams on graph sheets.',
                status: 'active',
                total_students: 40,
                submitted_count: 36,
                evaluated_count: 28,
                submissions_by_enrollment: {
                  'enr-aarav': {
                    status: 'submitted',
                    submitted_at: '2026-11-25 18:40',
                    notes: 'Uploaded 4-page scanned PDF with compass-drawn diagrams.',
                  },
                },
              },
              {
                id: 'hw-2',
                tenant_id: MOCK_TENANT.id,
                title: 'Quadratic Equations Word Problems Exercise 4.3',
                class_name: 'Class 10 - Section A',
                subject: 'Mathematics Standard',
                subject_code: '041',
                teacher_name: 'Mrs. Sunita Deshmukh (PGT Math)',
                assigned_date: '2026-11-24',
                due_date: '2026-11-29',
                max_marks: 25,
                description:
                  'Complete speed, distance and time problems using the quadratic discriminant formula.',
                status: 'active',
                total_students: 40,
                submitted_count: 38,
                evaluated_count: 35,
                submissions_by_enrollment: {},
              },
              {
                id: 'hw-3',
                tenant_id: MOCK_TENANT.id,
                title: 'Formal Letter Writing (Letter to the Editor)',
                class_name: 'Class 10 - Section B',
                subject: 'English Language',
                subject_code: '184',
                teacher_name: 'Ms. Priya Menon',
                assigned_date: '2026-11-22',
                due_date: '2026-11-26',
                max_marks: 15,
                description:
                  'Write a 150-word formal letter highlighting civic water conservation measures.',
                status: 'closed',
                total_students: 38,
                submitted_count: 38,
                evaluated_count: 38,
                submissions_by_enrollment: {
                  'enr-diya': {
                    status: 'evaluated',
                    submitted_at: '2026-11-24 19:15',
                    marks_obtained: 14,
                    feedback: 'Outstanding vocabulary, clean layout, and persuasive arguments.',
                  },
                },
              },
            ]
          : []
    );
  }

  private getSupabase() {
    try {
      return createAdminSupabase();
    } catch {
      return null;
    }
  }

  // 1. Tenancy & Campus
  async getTenantBySlug(slug: string): Promise<Tenant | null> {
    const local = this.tenants.find((t) => t.slug === slug || t.id === slug);
    if (local) return local;
    if (process.env.NODE_ENV === 'test') return null;

    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data } = await supabase
          .from('tenants')
          .select('*')
          .or(`slug.eq.${slug},id.eq.${slug}`)
          .maybeSingle();
        if (data) return data as Tenant;
      } catch {
        // Fallback to local store
      }
    }
    return null;
  }

  async getCampuses(tenantId: string): Promise<Campus[]> {
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data } = await supabase
          .from('campuses')
          .select('*')
          .eq('tenant_id', tenantId);
        if (data && data.length > 0) return data as Campus[];
      } catch {
        // Fallback
      }
    }
    return this.campuses.filter((c) => c.tenant_id === tenantId);
  }

  async getAcademicSessions(tenantId: string): Promise<AcademicSession[]> {
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data } = await supabase
          .from('academic_sessions')
          .select('*')
          .eq('tenant_id', tenantId);
        if (data && data.length > 0) return data as AcademicSession[];
      } catch {
        // Fallback
      }
    }
    return this.sessions.filter((s) => s.tenant_id === tenantId);
  }

  // 2. Classes & Academics
  async getClasses(tenantId: string): Promise<ClassGrade[]> {
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        const { data } = await supabase
          .from('classes')
          .select('*')
          .eq('tenant_id', tenantId)
          .order('display_order', { ascending: true });
        if (data && data.length > 0) return data as ClassGrade[];
      } catch {
        // Fallback
      }
    }
    return this.classes.filter((c) => c.tenant_id === tenantId);
  }

  async getSections(tenantId: string, classId?: string): Promise<Section[]> {
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        let query = supabase.from('sections').select('*').eq('tenant_id', tenantId);
        if (classId) query = query.eq('class_id', classId);
        const { data } = await query;
        if (data && data.length > 0) return data as Section[];
      } catch {
        // Fallback
      }
    }
    return this.sections.filter(
      (s) => s.tenant_id === tenantId && (!classId || s.class_id === classId)
    );
  }

  // 3. Students & Enrollments
  async getEnrollments(
    tenantId: string,
    filters?: { classId?: string; sectionId?: string; search?: string }
  ): Promise<StudentEnrollment[]> {
    return this.enrollments.filter((e) => {
      if (e.tenant_id !== tenantId) return false;
      if (filters?.classId && e.class_id !== filters.classId) return false;
      if (filters?.sectionId && e.section_id !== filters.sectionId) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        const nameMatch = e.student?.full_name.toLowerCase().includes(query);
        const admMatch = e.student?.admission_number.toLowerCase().includes(query);
        if (!nameMatch && !admMatch) return false;
      }
      return true;
    });
  }

  async getEnrollmentById(tenantId: string, enrollmentId: string): Promise<StudentEnrollment | null> {
    const item = this.enrollments.find((e) => e.tenant_id === tenantId && e.id === enrollmentId);
    return item || null;
  }

  async createStudentEnrollment(
    tenantId: string,
    payload: {
      fullName: string;
      admissionNumber: string;
      dob: string;
      gender: 'male' | 'female' | 'other';
      classId: string;
      sectionId: string;
      campusId: string;
    }
  ): Promise<StudentEnrollment> {
    const classObj = this.classes.find((c) => c.id === payload.classId);
    const secObj = this.sections.find((s) => s.id === payload.sectionId);
    const campusObj = this.campuses.find((c) => c.id === payload.campusId);

    const newStudentId = `stu-${Date.now()}`;
    const newEnrollmentId = `enr-${Date.now()}`;

    const newEnrollment: StudentEnrollment = {
      id: newEnrollmentId,
      tenant_id: tenantId,
      campus_id: payload.campusId,
      student_id: newStudentId,
      academic_session_id: 'session-2025-2026',
      class_id: payload.classId,
      section_id: payload.sectionId,
      roll_number: this.enrollments.length + 1,
      status: 'active',
      class_name: classObj?.name || 'Class',
      section_name: secObj?.name || 'A',
      campus_name: campusObj?.name || 'Main Campus',
      student: {
        id: newStudentId,
        tenant_id: tenantId,
        admission_number: payload.admissionNumber,
        full_name: payload.fullName,
        dob: payload.dob,
        gender: payload.gender,
        status: 'active',
        created_at: new Date().toISOString(),
      },
    };

    this.enrollments.push(newEnrollment);

    // Auto-create initial quarterly fee allocation
    const feeAlloc: StudentFeeAllocation = {
      id: `alloc-${Date.now()}`,
      tenant_id: tenantId,
      enrollment_id: newEnrollmentId,
      structure_id: 'struct-10-q4',
      title: 'Term Admission & Tuition Dues',
      due_date: '2027-01-15',
      due_amount: 19500,
      discount_amount: 0,
      paid_amount: 0,
      status: 'unpaid',
    };
    this.feeAllocations.push(feeAlloc);

    // Also attempt live Supabase insertion if connected
    const supabase = this.getSupabase();
    if (supabase) {
      try {
        await supabase.from('students').insert({
          id: newStudentId,
          tenant_id: tenantId,
          admission_number: payload.admissionNumber,
          full_name: payload.fullName,
          dob: payload.dob,
          gender: payload.gender,
          status: 'active',
        });
      } catch {
        // Fallback
      }
    }

    return newEnrollment;
  }

  // 4. Staff & Teachers
  async getEmployees(tenantId: string): Promise<Employee[]> {
    return this.employees.filter((emp) => emp.tenant_id === tenantId);
  }

  async createEmployee(
    tenantId: string,
    payload: {
      employeeCode: string;
      fullName: string;
      designation: string;
      department: string;
      email: string;
      phone: string;
      joiningDate: string;
      basicSalary: number;
    }
  ): Promise<Employee> {
    const newEmp: Employee = {
      id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tenant_id: tenantId,
      campus_id: this.campuses[0]?.id,
      employee_code: payload.employeeCode,
      full_name: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      joining_date: payload.joiningDate || new Date().toISOString().slice(0, 10),
      department_name: payload.department,
      designation_name: payload.designation,
      basic_salary: payload.basicSalary,
      status: 'active',
    };
    this.employees.push(newEmp);
    return newEmp;
  }

  async createOpeningFeeAllocation(
    tenantId: string,
    payload: {
      admissionNumber: string;
      studentName: string;
      feeHead: string;
      arrearsAmount: number;
      advanceBalance: number;
      dueDate: string;
    }
  ): Promise<StudentFeeAllocation> {
    const matchedEnrollment = this.enrollments.find(
      (e) =>
        e.tenant_id === tenantId &&
        e.student?.admission_number.toLowerCase() === payload.admissionNumber.toLowerCase()
    );
    const enrollmentId = matchedEnrollment?.id || `enr-ext-${payload.admissionNumber}`;
    const dueAmount = Math.max(0, payload.arrearsAmount);
    const paidAmount = Math.min(dueAmount, Math.max(0, payload.advanceBalance));
    const alloc: StudentFeeAllocation = {
      id: `alloc-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tenant_id: tenantId,
      enrollment_id: enrollmentId,
      structure_id: 'opening-balance-import',
      title: `${payload.feeHead} (${payload.studentName})`,
      due_date: payload.dueDate,
      due_amount: dueAmount,
      discount_amount: 0,
      paid_amount: paidAmount,
      status: dueAmount <= paidAmount ? 'paid' : paidAmount > 0 ? 'partially_paid' : 'unpaid',
    };
    this.feeAllocations.push(alloc);
    return alloc;
  }

  // 5. Attendance
  async getLatestAttendanceDate(tenantId: string): Promise<string> {
    const dates = this.attendance
      .filter((a) => a.tenant_id === tenantId)
      .map((a) => a.attendance_date)
      .sort((a, b) => b.localeCompare(a));
    return dates[0] || '2026-11-24';
  }

  async getAttendanceByDate(
    tenantId: string,
    attendanceDate: string,
    sectionId?: string
  ): Promise<StudentAttendance[]> {
    return this.attendance.filter((a) => {
      if (a.tenant_id !== tenantId) return false;
      if (a.attendance_date !== attendanceDate) return false;
      if (sectionId) {
        const enr = this.enrollments.find((e) => e.id === a.enrollment_id);
        if (enr?.section_id !== sectionId) return false;
      }
      return true;
    });
  }

  async markAttendance(
    tenantId: string,
    records: Array<{
      enrollmentId: string;
      attendanceDate: string;
      status: 'present' | 'absent' | 'late' | 'half_day' | 'excused';
      remarks?: string;
    }>
  ): Promise<{ recordedCount: number }> {
    for (const r of records) {
      const idx = this.attendance.findIndex(
        (a) =>
          a.tenant_id === tenantId &&
          a.enrollment_id === r.enrollmentId &&
          a.attendance_date === r.attendanceDate
      );
      if (idx >= 0) {
        this.attendance[idx].status = r.status;
        this.attendance[idx].remarks = r.remarks;
      } else {
        this.attendance.push({
          id: `att-${Date.now()}-${Math.random()}`,
          tenant_id: tenantId,
          enrollment_id: r.enrollmentId,
          attendance_date: r.attendanceDate,
          status: r.status,
          remarks: r.remarks,
        });
      }
    }
    return { recordedCount: records.length };
  }

  // 6. Fees & Transactions
  async getFeeAllocations(tenantId: string, enrollmentId?: string): Promise<StudentFeeAllocation[]> {
    return this.feeAllocations.filter(
      (a) => a.tenant_id === tenantId && (!enrollmentId || a.enrollment_id === enrollmentId)
    );
  }

  async getFeeTransactions(tenantId: string): Promise<FeeTransaction[]> {
    return this.feeTransactions.filter((tx) => tx.tenant_id === tenantId);
  }

  async recordPayment(
    tenantId: string,
    payload: {
      enrollmentId: string;
      allocationIds: string[];
      amount: number;
      paymentMethod: 'razorpay' | 'upi' | 'cash' | 'cheque' | 'bank_transfer' | 'dd';
      referenceNumber?: string;
      razorpayPaymentId?: string;
    }
  ): Promise<FeeTransaction> {
    const enr = this.enrollments.find((e) => e.id === payload.enrollmentId);
    const receiptNum = `REC-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const newTx: FeeTransaction = {
      id: `tx-${Date.now()}`,
      tenant_id: tenantId,
      receipt_number: receiptNum,
      enrollment_id: payload.enrollmentId,
      total_amount: payload.amount,
      payment_method: payload.paymentMethod,
      razorpay_payment_id: payload.razorpayPaymentId,
      reference_number: payload.referenceNumber,
      status: 'successful',
      recorded_at: new Date().toISOString(),
      student_name: enr?.student?.full_name || 'Student',
      admission_number: enr?.student?.admission_number || 'N/A',
    };

    this.feeTransactions.unshift(newTx);

    // Update allocations
    let remainingAmount = payload.amount;
    for (const allocId of payload.allocationIds) {
      const alloc = this.feeAllocations.find((a) => a.id === allocId);
      if (alloc && remainingAmount > 0) {
        const needed = alloc.due_amount - alloc.discount_amount - alloc.paid_amount;
        const settle = Math.min(needed, remainingAmount);
        alloc.paid_amount += settle;
        if (alloc.paid_amount >= alloc.due_amount - alloc.discount_amount) {
          alloc.status = 'paid';
        } else {
          alloc.status = 'partially_paid';
        }
        remainingAmount -= settle;
      }
    }

    return newTx;
  }

  // 7. Exams & Marks
  async getExamTerms(tenantId: string): Promise<ExamTerm[]> {
    return this.examTerms.filter((t) => t.tenant_id === tenantId);
  }

  async getExamMarksByEnrollment(tenantId: string, enrollmentId: string): Promise<ExamMark[]> {
    return this.examMarks.filter(
      (m) => m.tenant_id === tenantId && m.enrollment_id === enrollmentId
    );
  }

  async saveExamMarks(
    tenantId: string,
    records: Array<{
      scheduleId: string;
      enrollmentId: string;
      marksObtained: number;
      isAbsent?: boolean;
      remarks?: string;
      subjectName?: string;
      maxMarks?: number;
    }>
  ): Promise<{ savedCount: number }> {
    for (const rec of records) {
      const idx = this.examMarks.findIndex(
        (m) =>
          m.tenant_id === tenantId &&
          m.enrollment_id === rec.enrollmentId &&
          m.schedule_id === rec.scheduleId
      );
      if (idx >= 0) {
        this.examMarks[idx] = {
          ...this.examMarks[idx],
          marks_obtained: rec.marksObtained,
          is_absent: Boolean(rec.isAbsent),
          remarks: rec.remarks,
          subject_name: rec.subjectName || this.examMarks[idx].subject_name,
          max_marks: rec.maxMarks ?? this.examMarks[idx].max_marks ?? 80,
        };
      } else {
        this.examMarks.push({
          id: `mark-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tenant_id: tenantId,
          schedule_id: rec.scheduleId,
          enrollment_id: rec.enrollmentId,
          marks_obtained: rec.marksObtained,
          is_absent: Boolean(rec.isAbsent),
          remarks: rec.remarks,
          subject_name: rec.subjectName,
          max_marks: rec.maxMarks ?? 80,
        });
      }
    }
    return { savedCount: records.length };
  }

  // 8. Timetable
  async getTimetableSlots(tenantId: string, sectionId?: string): Promise<TimetableSlot[]> {
    return this.timetableSlots.filter(
      (s) => s.tenant_id === tenantId && (!sectionId || s.section_id === sectionId)
    );
  }

  async saveTimetableSlot(
    tenantId: string,
    slot: {
      sectionId: string;
      dayOfWeek: TimetableSlot['day_of_week'];
      periodNumber: number;
      subjectName: string;
      teacherName: string;
      roomNumber: string;
      startTime?: string;
      endTime?: string;
    }
  ): Promise<TimetableSlot> {
    const startTime = slot.startTime || `${String(7 + slot.periodNumber).padStart(2, '0')}:00`;
    const endTime = slot.endTime || `${String(7 + slot.periodNumber).padStart(2, '0')}:45`;
    const idx = this.timetableSlots.findIndex(
      (s) =>
        s.tenant_id === tenantId &&
        s.section_id === slot.sectionId &&
        s.day_of_week === slot.dayOfWeek &&
        s.period_number === slot.periodNumber
    );

    if (idx >= 0) {
      const updated: TimetableSlot = {
        ...this.timetableSlots[idx],
        subject_name: slot.subjectName,
        teacher_name: slot.teacherName,
        room_number: slot.roomNumber,
        start_time: startTime,
        end_time: endTime,
      };
      this.timetableSlots[idx] = updated;
      return updated;
    }

    const created: TimetableSlot = {
      id: `tt-${Date.now()}-${slot.dayOfWeek}-${slot.periodNumber}`,
      tenant_id: tenantId,
      academic_session_id: 'session-2025-2026',
      section_id: slot.sectionId,
      period_number: slot.periodNumber,
      period_name: `Period ${slot.periodNumber}`,
      start_time: startTime,
      end_time: endTime,
      day_of_week: slot.dayOfWeek,
      subject_name: slot.subjectName,
      teacher_name: slot.teacherName,
      room_number: slot.roomNumber,
    };
    this.timetableSlots.push(created);
    return created;
  }

  // 9. Facilities
  async getTransportRoutes(tenantId: string): Promise<TransportRoute[]> {
    return this.transportRoutes.filter((r) => r.tenant_id === tenantId);
  }

  async getLibraryBooks(tenantId: string): Promise<LibraryBook[]> {
    return this.libraryBooks.filter((b) => b.tenant_id === tenantId);
  }

  async adjustLibraryBookCopies(
    tenantId: string,
    bookTitleOrId: string,
    delta: 1 | -1
  ): Promise<LibraryBook | null> {
    const normalized = bookTitleOrId.trim().toLowerCase();
    const book = this.libraryBooks.find(
      (b) =>
        b.tenant_id === tenantId &&
        (b.id === bookTitleOrId ||
          b.title.toLowerCase() === normalized ||
          normalized.includes(b.title.toLowerCase().slice(0, 18)))
    );
    if (!book) return null;
    book.available_copies = Math.max(0, Math.min(book.total_copies, book.available_copies + delta));
    return book;
  }

  // 9b. Homework & Assignments
  async getHomeworkAssignments(tenantId: string): Promise<PortalHomeworkRecord[]> {
    const list = await this.ensureHomeworkAssignments(tenantId);
    return structuredClone(list);
  }

  async createHomeworkAssignment(
    tenantId: string,
    payload: {
      title: string;
      className: string;
      subject: string;
      dueDate: string;
      maxMarks: number;
      description: string;
      teacherName?: string;
    }
  ): Promise<PortalHomeworkRecord> {
    const current = await this.ensureHomeworkAssignments(tenantId);
    const codePrefix = payload.subject.slice(0, 3).toUpperCase();
    const created: PortalHomeworkRecord = {
      id: `hw-${Date.now()}`,
      tenant_id: tenantId,
      title: payload.title,
      class_name: payload.className,
      subject: payload.subject,
      subject_code: codePrefix,
      teacher_name: payload.teacherName || 'Mrs. Sunita Deshmukh (PGT Math)',
      assigned_date: new Date().toISOString().slice(0, 10),
      due_date: payload.dueDate,
      max_marks: payload.maxMarks || 20,
      description: payload.description || 'Complete textbook practice problems cleanly.',
      status: 'active',
      total_students: 40,
      submitted_count: 0,
      evaluated_count: 0,
      submissions_by_enrollment: {},
    };
    const next = [created, ...current];
    await this.commitDomain(this.homeworkAssignmentsByTenant, tenantId, 'homework_assignments', next);
    return structuredClone(created);
  }

  async submitStudentHomework(
    tenantId: string,
    payload: {
      homeworkId: string;
      enrollmentId: string;
      notes?: string;
    }
  ): Promise<PortalHomeworkRecord | null> {
    const current = await this.ensureHomeworkAssignments(tenantId);
    const idx = current.findIndex((h) => h.id === payload.homeworkId);
    if (idx < 0) return null;

    const hw = structuredClone(current[idx]);
    const alreadySubmitted = hw.submissions_by_enrollment[payload.enrollmentId]?.status;
    hw.submissions_by_enrollment[payload.enrollmentId] = {
      status: 'submitted',
      submitted_at: new Date().toISOString().slice(0, 16).replace('T', ' '),
      notes: payload.notes || 'Work submitted via Student Portal',
    };
    if (!alreadySubmitted || alreadySubmitted === 'pending') {
      hw.submitted_count = Math.min(hw.total_students, hw.submitted_count + 1);
    }
    const next = [...current];
    next[idx] = hw;
    await this.commitDomain(this.homeworkAssignmentsByTenant, tenantId, 'homework_assignments', next);
    return structuredClone(hw);
  }

  // 9c. Transfer Certificates
  private async ensureTransferCertificates(
    tenantId: string
  ): Promise<TransferCertificateRecord[]> {
    return this.hydrateDomain(
      this.transferCertificatesByTenant,
      tenantId,
      'transfer_certificates',
      (): TransferCertificateRecord[] =>
        tenantId === MOCK_TENANT.id ? structuredClone(INITIAL_TC_REGISTRY) : []
    );
  }

  async getTransferCertificates(tenantId: string): Promise<TransferCertificateRecord[]> {
    const list = await this.ensureTransferCertificates(tenantId);
    return list.map((r) => ({ ...r }));
  }

  async saveTransferCertificate(
    tenantId: string,
    record: TransferCertificateRecord
  ): Promise<TransferCertificateRecord> {
    const current = await this.ensureTransferCertificates(tenantId);
    const next = [record, ...current];
    await this.commitDomain(this.transferCertificatesByTenant, tenantId, 'transfer_certificates', next);
    return { ...record };
  }

  async revokeTransferCertificate(
    tenantId: string,
    id: string
  ): Promise<TransferCertificateRecord | null> {
    const current = await this.ensureTransferCertificates(tenantId);
    const idx = current.findIndex((record) => record.id === id);
    if (idx < 0) return null;
    const updated: TransferCertificateRecord = {
      ...current[idx],
      status: 'REVOKED',
    };
    const next = [...current];
    next[idx] = updated;
    await this.commitDomain(this.transferCertificatesByTenant, tenantId, 'transfer_certificates', next);
    return { ...updated };
  }

  // 9d. Student Leave Requests (Parent -> Teacher Attendance Sync)
  private async ensureLeaveRequests(tenantId: string): Promise<LeaveRequest[]> {
    return this.hydrateDomain(
      this.leaveRequestsByTenant,
      tenantId,
      'leave_requests',
      (): LeaveRequest[] =>
        tenantId === MOCK_TENANT.id
          ? [
              {
                id: 'LV-2026-001',
                studentId: 'enr-aarav',
                studentName: 'Aarav Sharma',
                gradeSection: 'Class 10 - Section A',
                rollNo: '14',
                leaveType: 'MEDICAL',
                startDate: '2026-11-12',
                endDate: '2026-11-13',
                isHalfDay: false,
                totalDays: 2,
                reason: 'Acute seasonal flu and doctor-advised rest',
                attachmentName: 'dr_gupta_prescription.pdf',
                parentContact: '+91 98100 12345',
                status: 'APPROVED',
                appliedAt: '2026-11-11T18:30:00Z',
                decidedAt: '2026-11-12T07:45:00Z',
                teacherRemarks: 'Sanctioned by Class Teacher. Medical certificate received.',
              },
              {
                id: 'LV-2026-002',
                studentId: 'enr-rohan',
                studentName: 'Rohan Mehra',
                gradeSection: 'Class 10 - Section A',
                rollNo: '02',
                leaveType: 'OUT_OF_STATION',
                startDate: '2026-12-09',
                endDate: '2026-12-10',
                isHalfDay: false,
                totalDays: 2,
                reason: 'Inter-School Debate Tournament representation in Chandigarh.',
                parentContact: '+91 98223 45678',
                status: 'PENDING',
                appliedAt: '2026-12-07T18:00:00Z',
              },
              {
                id: 'LV-2026-003',
                studentId: 'enr-ananya',
                studentName: 'Ananya Deshmukh',
                gradeSection: 'Class 10 - Section A',
                rollNo: '01',
                leaveType: 'MEDICAL',
                startDate: '2026-12-09',
                endDate: '2026-12-09',
                isHalfDay: false,
                totalDays: 1,
                reason: 'Viral fever and ENT checkup appointment.',
                parentContact: '+91 98112 34567',
                status: 'PENDING',
                appliedAt: '2026-12-07T20:15:00Z',
              },
            ]
          : []
    );
  }

  async getLeaveRequests(
    tenantId: string,
    filters?: { enrollmentId?: string }
  ): Promise<LeaveRequest[]> {
    const list = await this.ensureLeaveRequests(tenantId);
    return list
      .filter((record) => !filters?.enrollmentId || record.studentId === filters.enrollmentId)
      .map((r) => ({ ...r }));
  }

  async submitLeaveRequest(tenantId: string, record: LeaveRequest): Promise<LeaveRequest> {
    const current = await this.ensureLeaveRequests(tenantId);
    const next = [record, ...current];
    await this.commitDomain(this.leaveRequestsByTenant, tenantId, 'leave_requests', next);
    return { ...record };
  }

  async decideLeaveRequest(
    tenantId: string,
    leaveId: string,
    decision: 'APPROVE' | 'REJECT',
    remarks?: string
  ): Promise<LeaveRequest | null> {
    const current = await this.ensureLeaveRequests(tenantId);
    const idx = current.findIndex((record) => record.id === leaveId);
    if (idx < 0) return null;
    const updated = processLeaveDecision(current[idx], decision, remarks);
    const next = [...current];
    next[idx] = updated;
    await this.commitDomain(this.leaveRequestsByTenant, tenantId, 'leave_requests', next);
    return { ...updated };
  }

  // 9e. School Noticeboard & Acknowledgements
  private async ensureNotices(tenantId: string): Promise<SchoolNotice[]> {
    return this.hydrateDomain(
      this.schoolNoticesByTenant,
      tenantId,
      'school_notices',
      (): SchoolNotice[] =>
        tenantId === MOCK_TENANT.id ? structuredClone(INITIAL_SCHOOL_CIRCULARS) : []
    );
  }

  private async ensureNoticeAcknowledgements(
    tenantId: string
  ): Promise<Record<string, string[]>> {
    return this.hydrateDomain(
      this.acknowledgedNoticesByTenant,
      tenantId,
      'notice_acknowledgements',
      (): Record<string, string[]> => ({})
    );
  }

  async getNotices(
    tenantId: string,
    userId = 'default'
  ): Promise<{ notices: SchoolNotice[]; acknowledgedIds: string[] }> {
    const [notices, ackMap] = await Promise.all([
      this.ensureNotices(tenantId),
      this.ensureNoticeAcknowledgements(tenantId),
    ]);
    return {
      notices: structuredClone(notices),
      acknowledgedIds: [...(ackMap[userId] || [])],
    };
  }

  async publishNotice(
    tenantId: string,
    payload: Omit<SchoolNotice, 'id' | 'circularNo' | 'publishDate' | 'readReceiptCount'>
  ): Promise<SchoolNotice> {
    const current = await this.ensureNotices(tenantId);
    const circularNo = `DPGA/CIR/2026-27/${String(current.length + 85).padStart(3, '0')}`;
    const created: SchoolNotice = {
      ...payload,
      id: `cir-${Date.now()}`,
      circularNo,
      publishDate: new Date().toISOString().split('T')[0],
      readReceiptCount: 0,
    };
    const next = [created, ...current];
    await this.commitDomain(this.schoolNoticesByTenant, tenantId, 'school_notices', next);
    return structuredClone(created);
  }

  async acknowledgeNotice(
    tenantId: string,
    noticeId: string,
    userId = 'default'
  ): Promise<SchoolNotice | null> {
    const [current, ackMap] = await Promise.all([
      this.ensureNotices(tenantId),
      this.ensureNoticeAcknowledgements(tenantId),
    ]);
    const idx = current.findIndex((record) => record.id === noticeId);
    if (idx < 0) return null;

    const userAckIds = ackMap[userId] || [];
    if (userAckIds.includes(noticeId)) {
      return structuredClone(current[idx]);
    }

    const res = recordNoticeAcknowledgement(current[idx], userId);
    const nextNotices = [...current];
    nextNotices[idx] = res.updatedNotice;
    const nextAckMap: Record<string, string[]> = {
      ...ackMap,
      [userId]: [...userAckIds, noticeId],
    };

    await this.commitDomain(this.schoolNoticesByTenant, tenantId, 'school_notices', nextNotices);
    await this.commitDomain(
      this.acknowledgedNoticesByTenant,
      tenantId,
      'notice_acknowledgements',
      nextAckMap
    );
    return structuredClone(res.updatedNotice);
  }

  // 9f. Admissions CRM Leads
  private async ensureAdmissionLeads(tenantId: string): Promise<AdmissionLead[]> {
    return this.hydrateDomain(
      this.admissionLeadsByTenant,
      tenantId,
      'admission_leads',
      (): AdmissionLead[] =>
        tenantId === MOCK_TENANT.id
          ? [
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
            ]
          : []
    );
  }

  async getAdmissionLeads(tenantId: string): Promise<AdmissionLead[]> {
    const list = await this.ensureAdmissionLeads(tenantId);
    return list.map((r) => ({ ...r }));
  }

  async createAdmissionLead(tenantId: string, record: AdmissionLead): Promise<AdmissionLead> {
    const current = await this.ensureAdmissionLeads(tenantId);
    const next = [record, ...current];
    await this.commitDomain(this.admissionLeadsByTenant, tenantId, 'admission_leads', next);
    return { ...record };
  }

  async advanceAdmissionLead(
    tenantId: string,
    leadId: string,
    nextStatus: AdmissionLead['status']
  ): Promise<AdmissionLead | null> {
    const current = await this.ensureAdmissionLeads(tenantId);
    const idx = current.findIndex((record) => record.id === leadId);
    if (idx < 0) return null;
    const check = transitionLeadStatus(current[idx].status, nextStatus);
    if (!check.isValid) return null;
    const updated: AdmissionLead = {
      ...current[idx],
      status: nextStatus,
    };
    const next = [...current];
    next[idx] = updated;
    await this.commitDomain(this.admissionLeadsByTenant, tenantId, 'admission_leads', next);
    return { ...updated };
  }

  // 9g. Issued Certificates & Student/Parent Requests
  private async ensureIssuedCertificates(
    tenantId: string
  ): Promise<PortalIssuedCertificate[]> {
    return this.hydrateDomain(
      this.issuedCertificatesByTenant,
      tenantId,
      'issued_certificates',
      (): PortalIssuedCertificate[] =>
        tenantId === MOCK_TENANT.id
          ? [
              {
                id: 'cert-1',
                certNumber: 'CERT-2026-081',
                studentName: 'Aarav Mehta',
                admissionNumber: 'DPGA/2021/1042',
                className: 'Class 10 - Section A',
                certificateType: 'Bonafide',
                issueDate: '2026-11-26',
                issuedBy: 'Dr. Anand Swaroop (Principal)',
                status: 'valid',
              },
              {
                id: 'cert-2',
                certNumber: 'CERT-2026-080',
                studentName: 'Diya Sharma',
                admissionNumber: 'ADM-2024-002',
                className: 'Class 10 - Section B',
                certificateType: 'Character & Conduct',
                issueDate: '2026-11-25',
                issuedBy: 'Dr. Anand Swaroop (Principal)',
                status: 'valid',
              },
              {
                id: 'cert-3',
                certNumber: 'CERT-2026-079',
                studentName: 'Rohan Mehra',
                admissionNumber: 'DPGA/2021/1045',
                className: 'Class 10 - Section A',
                certificateType: 'Sports Achievement',
                issueDate: '2026-11-20',
                issuedBy: 'Coach Balwant Singh (Sports Director)',
                status: 'valid',
              },
              {
                id: 'cert-4',
                certNumber: 'CERT-2026-078',
                studentName: 'Ananya Iyer',
                admissionNumber: 'ADM-2024-004',
                className: 'Class 12 - Science',
                certificateType: 'Fee Paid Certificate',
                issueDate: '2026-11-18',
                issuedBy: 'Accounts Bursar Office',
                status: 'valid',
              },
            ]
          : []
    );
  }

  private async ensureCertificateRequests(
    tenantId: string
  ): Promise<PortalCertificateRequest[]> {
    return this.hydrateDomain(
      this.certificateRequestsByTenant,
      tenantId,
      'certificate_requests',
      (): PortalCertificateRequest[] =>
        tenantId === MOCK_TENANT.id
          ? [
              {
                id: 'req-01',
                requestRef: 'REQ-CERT-2026-0041',
                enrollmentId: 'enr-aarav',
                studentName: 'Aarav Sharma',
                admissionNo: 'DPGA/2021/1042',
                className: 'Class 10 - Section A',
                type: 'Character & Conduct Certificate',
                purpose: 'NTSE Stage-2 National Talent Scholarship Registration',
                urgency: 'Normal (3-5 Days)',
                requestedDate: '2026-11-20',
                status: 'Processing & Signing',
                remarks: 'Signed by Class Teacher. Pending Vice Principal seal.',
              },
              {
                id: 'req-02',
                requestRef: 'REQ-CERT-2026-0042',
                enrollmentId: 'enr-rohan',
                studentName: 'Rohan Mehra',
                admissionNo: 'DPGA/2021/1045',
                className: 'Class 10 - Section A',
                type: 'Bonafide Student Certificate',
                purpose: 'Passport renewal and family travel documentation',
                urgency: 'Urgent (24 Hours)',
                requestedDate: '2026-12-07',
                status: 'Pending Admin Review',
                remarks: 'Submitted by Parent Guardian via Parent Portal.',
              },
            ]
          : []
    );
  }

  async getIssuedCertificates(
    tenantId: string,
    filters?: { admissionNumber?: string; studentName?: string }
  ): Promise<PortalIssuedCertificate[]> {
    const list = await this.ensureIssuedCertificates(tenantId);
    const admNorm = filters?.admissionNumber?.trim().toLowerCase();
    const nameNorm = filters?.studentName?.trim().toLowerCase();
    return list
      .filter((record) => {
        if (admNorm && record.admissionNumber.toLowerCase() === admNorm) return true;
        if (nameNorm && record.studentName.toLowerCase() === nameNorm) return true;
        return !admNorm && !nameNorm;
      })
      .map((r) => ({ ...r }));
  }

  async issueCertificateRecord(
    tenantId: string,
    payload: Omit<PortalIssuedCertificate, 'id' | 'certNumber' | 'issueDate' | 'status'>
  ): Promise<PortalIssuedCertificate> {
    const current = await this.ensureIssuedCertificates(tenantId);
    const created: PortalIssuedCertificate = {
      ...payload,
      id: `cert-${Date.now()}`,
      certNumber: `CERT-2026-${String(current.length + 82).padStart(3, '0')}`,
      issueDate: new Date().toISOString().slice(0, 10),
      status: 'valid',
    };
    const next = [created, ...current];
    await this.commitDomain(this.issuedCertificatesByTenant, tenantId, 'issued_certificates', next);
    return { ...created };
  }

  async getCertificateRequests(
    tenantId: string,
    filters?: { enrollmentId?: string }
  ): Promise<PortalCertificateRequest[]> {
    const list = await this.ensureCertificateRequests(tenantId);
    return list
      .filter((record) => !filters?.enrollmentId || record.enrollmentId === filters.enrollmentId)
      .map((r) => ({ ...r }));
  }

  async submitCertificateRequest(
    tenantId: string,
    payload: Omit<PortalCertificateRequest, 'id' | 'requestRef' | 'requestedDate' | 'status'>
  ): Promise<PortalCertificateRequest> {
    const current = await this.ensureCertificateRequests(tenantId);
    const created: PortalCertificateRequest = {
      ...payload,
      id: `req-${Date.now()}`,
      requestRef: `REQ-CERT-2026-${String(current.length + 42).padStart(4, '0')}`,
      requestedDate: new Date().toISOString().slice(0, 10),
      status: 'Pending Admin Review',
    };
    const next = [created, ...current];
    await this.commitDomain(
      this.certificateRequestsByTenant,
      tenantId,
      'certificate_requests',
      next
    );
    return { ...created };
  }

  async approveCertificateRequest(
    tenantId: string,
    requestId: string
  ): Promise<{ request: PortalCertificateRequest; certificate: PortalIssuedCertificate } | null> {
    const current = await this.ensureCertificateRequests(tenantId);
    const idx = current.findIndex((record) => record.id === requestId);
    if (idx < 0) return null;

    const req = current[idx];
    const updatedReq: PortalCertificateRequest = {
      ...req,
      status: 'Ready for Collection',
      remarks: 'Approved & digitally signed by Principal Office.',
    };
    const next = [...current];
    next[idx] = updatedReq;
    await this.commitDomain(
      this.certificateRequestsByTenant,
      tenantId,
      'certificate_requests',
      next
    );

    const typeMap: PortalIssuedCertificate['certificateType'] = req.type.includes('Character')
      ? 'Character & Conduct'
      : req.type.includes('Sports')
      ? 'Sports Achievement'
      : req.type.includes('Fee')
      ? 'Fee Paid Certificate'
      : req.type.includes('Merit')
      ? 'Merit Certificate'
      : 'Bonafide';

    const certificate = await this.issueCertificateRecord(tenantId, {
      studentName: req.studentName,
      admissionNumber: req.admissionNo,
      className: req.className,
      certificateType: typeMap,
      issuedBy: 'Dr. Anand Swaroop (Principal)',
    });

    return { request: updatedReq, certificate };
  }

  // 9h. Grievance Helpdesk Tickets
  private async ensureGrievanceTickets(tenantId: string): Promise<GrievanceTicket[]> {
    return this.hydrateDomain(
      this.grievanceTicketsByTenant,
      tenantId,
      'grievance_tickets',
      (): GrievanceTicket[] =>
        tenantId === MOCK_TENANT.id ? structuredClone(INITIAL_GRIEVANCE_TICKETS) : []
    );
  }

  async getGrievanceTickets(tenantId: string): Promise<GrievanceTicket[]> {
    const list = await this.ensureGrievanceTickets(tenantId);
    return structuredClone(list);
  }

  async createGrievanceTicket(tenantId: string, ticket: GrievanceTicket): Promise<GrievanceTicket> {
    const current = await this.ensureGrievanceTickets(tenantId);
    const next = [ticket, ...current];
    await this.commitDomain(this.grievanceTicketsByTenant, tenantId, 'grievance_tickets', next);
    return structuredClone(ticket);
  }

  async replyGrievanceTicket(
    tenantId: string,
    ticketId: string,
    message: GrievanceMessage
  ): Promise<GrievanceTicket | null> {
    const current = await this.ensureGrievanceTickets(tenantId);
    const idx = current.findIndex((record) => record.id === ticketId);
    if (idx < 0) return null;
    const updated: GrievanceTicket = {
      ...current[idx],
      messages: [...current[idx].messages, message],
    };
    const next = [...current];
    next[idx] = updated;
    await this.commitDomain(this.grievanceTicketsByTenant, tenantId, 'grievance_tickets', next);
    return structuredClone(updated);
  }

  async escalateGrievanceTicket(
    tenantId: string,
    ticketId: string,
    reason: string
  ): Promise<GrievanceTicket | null> {
    const current = await this.ensureGrievanceTickets(tenantId);
    const idx = current.findIndex((record) => record.id === ticketId);
    if (idx < 0) return null;
    const escalated = escalateTicketToPrincipal(current[idx], reason);
    const next = [...current];
    next[idx] = escalated;
    await this.commitDomain(this.grievanceTicketsByTenant, tenantId, 'grievance_tickets', next);
    return structuredClone(escalated);
  }

  async resolveGrievanceTicketRecord(
    tenantId: string,
    ticketId: string,
    resolutionNotes: string,
    officerName: string
  ): Promise<GrievanceTicket | null> {
    const current = await this.ensureGrievanceTickets(tenantId);
    const idx = current.findIndex((record) => record.id === ticketId);
    if (idx < 0) return null;
    const resolved = resolveGrievanceTicket(current[idx], resolutionNotes, officerName);
    const next = [...current];
    next[idx] = resolved;
    await this.commitDomain(this.grievanceTicketsByTenant, tenantId, 'grievance_tickets', next);
    return structuredClone(resolved);
  }

  // 9i. Parent-Teacher Meeting (PTM) Slots
  async getPtmSlots(tenantId: string): Promise<PtmSlot[]> {
    const list = await this.ensurePtmSlots(tenantId);
    return list.map((slot) => ({ ...slot }));
  }

  async reservePtmSlot(
    tenantId: string,
    slotId: string,
    booking: {
      studentId: string;
      studentName: string;
      parentName: string;
      studentRollNo: string;
      discussionNotes?: string;
    }
  ): Promise<PtmSlot[]> {
    const current = await this.ensurePtmSlots(tenantId);
    const updated = bookPtmSlot(current, slotId, booking);
    await this.commitDomain(this.ptmSlotsByTenant, tenantId, 'ptm_slots', updated);
    return updated.map((slot) => ({ ...slot }));
  }

  async releasePtmSlot(tenantId: string, slotId: string): Promise<PtmSlot[]> {
    const current = await this.ensurePtmSlots(tenantId);
    const updated = cancelPtmSlot(current, slotId);
    await this.commitDomain(this.ptmSlotsByTenant, tenantId, 'ptm_slots', updated);
    return updated.map((slot) => ({ ...slot }));
  }

  // 9j. Parental Excursion & Medical Consent
  async getConsentRecords(tenantId: string): Promise<StudentConsentRecord[]> {
    const list = await this.hydrateDomain(
      this.consentRecordsByTenant,
      tenantId,
      'consent_records',
      () => structuredClone(INITIAL_STUDENT_CONSENTS)
    );
    return list.map((rec) => ({ ...rec }));
  }

  async saveConsentDecision(
    tenantId: string,
    payload: {
      campaignId: string;
      studentId: string;
      studentName?: string;
      admissionNo?: string;
      classSection?: string;
      rollNo?: string;
      decision: 'GRANTED' | 'DECLINED';
      parentName: string;
      emergencyPhone: string;
      notes?: string;
    }
  ): Promise<StudentConsentRecord[]> {
    const current = await this.getConsentRecords(tenantId);
    const exists = current.some(
      (r) => r.campaignId === payload.campaignId && r.studentId === payload.studentId
    );

    const updated = exists
      ? recordParentalConsent(
          current,
          payload.campaignId,
          payload.studentId,
          payload.decision,
          payload.parentName,
          payload.emergencyPhone,
          payload.notes
        )
      : [
          ...current,
          {
            id: `con-${Date.now()}`,
            campaignId: payload.campaignId,
            studentId: payload.studentId,
            studentName: payload.studentName || 'Student',
            admissionNo: payload.admissionNo || 'DPGA/2021/1042',
            classSection: payload.classSection || 'Class 10-A',
            rollNo: payload.rollNo || '14',
            status: payload.decision,
            parentName: payload.parentName,
            emergencyPhone: payload.emergencyPhone,
            decidedAt: new Date().toISOString(),
            specialMedicalNotes: payload.notes,
          },
        ];

    await this.commitDomain(this.consentRecordsByTenant, tenantId, 'consent_records', updated);
    return updated.map((rec) => ({ ...rec }));
  }

  // 9k. Departmental Stock Requisitions
  async getRequisitions(tenantId: string): Promise<IndentRequisition[]> {
    const list = await this.hydrateDomain(
      this.requisitionsByTenant,
      tenantId,
      'requisitions',
      () => structuredClone(INITIAL_REQUISITIONS)
    );
    return list.map((r) => ({ ...r }));
  }

  async submitRequisition(
    tenantId: string,
    payload: {
      department: DepartmentType;
      requesterName: string;
      requesterEmployeeCode: string;
      itemName: string;
      quantityRequested: number;
      unit: string;
      priority: RequisitionPriority;
      justificationPurpose: string;
    }
  ): Promise<{ requisition: IndentRequisition; requisitions: IndentRequisition[] }> {
    const current = await this.getRequisitions(tenantId);
    const requisition = createRequisition({
      ...payload,
      sequence: current.length + 90,
    });
    const next = [requisition, ...current];
    await this.commitDomain(this.requisitionsByTenant, tenantId, 'requisitions', next);
    return { requisition, requisitions: next.map((r) => ({ ...r })) };
  }

  async advanceRequisitionStatus(
    tenantId: string,
    reqId: string,
    newStatus: RequisitionStatus,
    remarks: string
  ): Promise<{ updatedItem?: IndentRequisition; requisitions: IndentRequisition[] }> {
    const current = await this.getRequisitions(tenantId);
    const { updatedRecords, updatedItem } = updateRequisitionStatus(
      current,
      reqId,
      newStatus,
      remarks
    );
    await this.commitDomain(this.requisitionsByTenant, tenantId, 'requisitions', updatedRecords);
    return { updatedItem: updatedItem || undefined, requisitions: updatedRecords.map((r) => ({ ...r })) };
  }

  // 9l. Campus Bookstore & Uniform Store
  async getStoreState(tenantId: string): Promise<{ catalog: StoreItem[]; orders: StoreOrder[] }> {
    const catalog = await this.hydrateDomain(
      this.storeCatalogByTenant,
      tenantId,
      'store_catalog',
      () => structuredClone(INITIAL_STORE_CATALOG)
    );
    const orders = await this.hydrateDomain(
      this.storeOrdersByTenant,
      tenantId,
      'store_orders',
      () =>
        structuredClone(INITIAL_STORE_ORDERS).map((o, idx) =>
          idx === 0 ? { ...o, admissionNo: 'DPGA/2021/1042', studentName: 'Aarav Sharma' } : o
        )
    );
    return {
      catalog: catalog.map((c) => ({ ...c })),
      orders: orders.map((o) => ({ ...o, items: [...o.items] })),
    };
  }

  async reserveStoreItems(
    tenantId: string,
    payload: {
      admissionNo: string;
      studentName: string;
      gradeClass: string;
      requestedItems: Array<{ itemId: string; quantity: number; selectedSize?: UniformSize }>;
    }
  ): Promise<{ order: StoreOrder; catalog: StoreItem[]; orders: StoreOrder[] }> {
    const state = await this.getStoreState(tenantId);
    const result = createStoreReservation({
      admissionNo: payload.admissionNo,
      studentName: payload.studentName,
      gradeClass: payload.gradeClass,
      requestedItems: payload.requestedItems,
      catalog: state.catalog,
      paymentStatus: 'PAID',
      pickupSlot: 'Counter B (Ground Floor - Main Atrium) • Ready for Collection',
    });
    const nextOrders = [result.order, ...state.orders];
    await Promise.all([
      this.commitDomain(this.storeCatalogByTenant, tenantId, 'store_catalog', result.updatedCatalog),
      this.commitDomain(this.storeOrdersByTenant, tenantId, 'store_orders', nextOrders),
    ]);
    return {
      order: result.order,
      catalog: result.updatedCatalog.map((c) => ({ ...c })),
      orders: nextOrders.map((o) => ({ ...o, items: [...o.items] })),
    };
  }

  async collectStoreOrder(
    tenantId: string,
    orderId: string
  ): Promise<{ orders: StoreOrder[] }> {
    const state = await this.getStoreState(tenantId);
    const updatedOrders = markOrderCollected(state.orders, orderId);
    await this.commitDomain(this.storeOrdersByTenant, tenantId, 'store_orders', updatedOrders);
    return { orders: updatedOrders.map((o) => ({ ...o, items: [...o.items] })) };
  }

  async adjustStoreStock(
    tenantId: string,
    itemId: string,
    delta: number
  ): Promise<{ catalog: StoreItem[] }> {
    const state = await this.getStoreState(tenantId);
    const nextCatalog = state.catalog.map((item) =>
      item.id === itemId
        ? { ...item, availableStock: Math.max(0, item.availableStock + delta) }
        : item
    );
    await this.commitDomain(this.storeCatalogByTenant, tenantId, 'store_catalog', nextCatalog);
    return { catalog: nextCatalog.map((c) => ({ ...c })) };
  }

  // 9m. Infirmary, Health Cards & Medical Exemptions
  async getHealthState(
    tenantId: string,
    studentId?: string
  ): Promise<{ cards: StudentHealthCard[]; visits: InfirmaryVisitRecord[] }> {
    const state = await this.ensureHealthState(tenantId);
    const visits = studentId
      ? state.visits.filter((v) => v.studentId === studentId)
      : state.visits;
    const cards = studentId
      ? state.cards.filter((c) => c.studentId === studentId)
      : state.cards;
    return {
      cards: cards.map((c) => ({ ...c, chronicConditions: [...c.chronicConditions] })),
      visits: visits.map((v) => ({ ...v })),
    };
  }

  async logInfirmaryVisit(
    tenantId: string,
    payload: {
      studentId: string;
      complaint: string;
      temperatureF: number;
      pulseRateBpm: number;
      firstAidGiven: string;
    }
  ): Promise<{ visit: InfirmaryVisitRecord | null; visits: InfirmaryVisitRecord[] }> {
    const state = await this.ensureHealthState(tenantId);
    const card = state.cards.find((c) => c.studentId === payload.studentId);
    if (!card) return { visit: null, visits: state.visits };

    const evalRes = evaluateInfirmaryTriage(
      payload.complaint,
      payload.temperatureF,
      card.chronicConditions
    );
    const visit: InfirmaryVisitRecord = {
      visitId: `OPD-2026-${String(state.visits.length + 100)}`,
      studentId: card.studentId,
      studentName: card.studentName,
      gradeSection: card.gradeSection,
      timestamp: new Date().toISOString(),
      chiefComplaint: payload.complaint,
      temperatureF: payload.temperatureF,
      pulseRateBpm: payload.pulseRateBpm,
      triageLevel: evalRes.triage,
      firstAidGiven: payload.firstAidGiven || 'Rest provided under observation',
      attendingNurse: 'Nurse Sarojini Devi (RN)',
      parentNotified: evalRes.requiresImmediateParentCall,
      status: evalRes.triage === 'ROUTINE' ? 'DISCHARGED_TO_CLASS' : 'UNDER_OBSERVATION',
    };

    const nextVisits = [visit, ...state.visits];
    await this.commitDomain(this.infirmaryVisitsByTenant, tenantId, 'infirmary_visits', nextVisits);
    return { visit, visits: nextVisits.map((v) => ({ ...v })) };
  }

  async dischargeInfirmaryVisit(
    tenantId: string,
    visitId: string,
    nextStatus: 'DISCHARGED_TO_CLASS' | 'HOSPITAL_TRANSFERRED'
  ): Promise<{ visits: InfirmaryVisitRecord[] }> {
    const state = await this.ensureHealthState(tenantId);
    const nextVisits = state.visits.map((v) =>
      v.visitId === visitId
        ? {
            ...v,
            status: nextStatus,
            dischargeNotes:
              nextStatus === 'DISCHARGED_TO_CLASS'
                ? 'Vitals stabilized under observation; cleared to resume class.'
                : 'Referred to partner hospital emergency wing with nurse escort.',
          }
        : v
    );
    await this.commitDomain(this.infirmaryVisitsByTenant, tenantId, 'infirmary_visits', nextVisits);
    return { visits: nextVisits.map((v) => ({ ...v })) };
  }

  async updateStudentBiometrics(
    tenantId: string,
    payload: { studentId: string; heightCm: number; weightKg: number }
  ): Promise<{ cards: StudentHealthCard[] }> {
    const state = await this.ensureHealthState(tenantId);
    const bmiRes = calculateBmiAndCategory(payload.weightKg, payload.heightCm);
    const nextCards = state.cards.map((c) =>
      c.studentId === payload.studentId
        ? {
            ...c,
            heightCm: payload.heightCm,
            weightKg: payload.weightKg,
            bmi: bmiRes.bmi,
            bmiCategory: bmiRes.category,
            lastCheckedDate: new Date().toISOString().slice(0, 10),
          }
        : c
    );
    await this.commitDomain(this.healthCardsByTenant, tenantId, 'health_cards', nextCards);
    return { cards: nextCards.map((c) => ({ ...c, chronicConditions: [...c.chronicConditions] })) };
  }

  async submitMedicalExemption(
    tenantId: string,
    payload: { studentId: string; studentName: string; reason: string; duration: string; type: string }
  ) {
    const list = await this.hydrateDomain(
      this.medicalExemptionsByTenant,
      tenantId,
      'medical_exemptions',
      () => []
    );
    const created = {
      id: `med-ex-${Date.now()}`,
      ...payload,
      submittedAt: new Date().toISOString(),
    };
    await this.commitDomain(
      this.medicalExemptionsByTenant,
      tenantId,
      'medical_exemptions',
      [created, ...list]
    );
    return created;
  }

  // 9n. Canteen Smart Wallet & Shared Facility Bookings
  private async ensureCanteenWallets(
    tenantId: string,
    studentId = 'enr-aarav',
    studentName?: string,
    classSection?: string
  ): Promise<{ wallets: Record<string, StudentCanteenWallet>; wallet: StudentCanteenWallet }> {
    const wallets = await this.hydrateDomain(
      this.canteenWalletsByTenant,
      tenantId,
      'canteen_wallets',
      () => ({
        'enr-aarav': {
          ...INITIAL_STUDENT_WALLET,
          studentId: 'enr-aarav',
          studentName: 'Aarav Sharma',
          classSection: 'Class 10-A',
        },
      })
    );
    let wallet = wallets[studentId];
    if (!wallet) {
      wallet = {
        ...INITIAL_STUDENT_WALLET,
        studentId,
        studentName: studentName || 'Aarav Sharma',
        classSection: classSection || 'Class 10-A',
      };
      const updatedMap = { ...wallets, [studentId]: wallet };
      await this.commitDomain(this.canteenWalletsByTenant, tenantId, 'canteen_wallets', updatedMap);
      return { wallets: updatedMap, wallet };
    }
    return { wallets, wallet };
  }

  async getCanteenState(
    tenantId: string,
    studentId = 'enr-aarav',
    studentName?: string,
    classSection?: string
  ): Promise<{ wallet: StudentCanteenWallet; transactions: CanteenTransaction[] }> {
    const { wallet } = await this.ensureCanteenWallets(tenantId, studentId, studentName, classSection);
    const txns = await this.hydrateDomain(
      this.canteenTransactionsByTenant,
      tenantId,
      'canteen_transactions',
      () => structuredClone(INITIAL_CANTEEN_TRANSACTIONS)
    );
    return {
      wallet: { ...wallet, allergenAlerts: [...wallet.allergenAlerts] },
      transactions: txns.map((t) => ({ ...t })),
    };
  }

  async rechargeCanteenWallet(
    tenantId: string,
    studentId: string,
    amount: number,
    studentName?: string,
    classSection?: string
  ): Promise<StudentCanteenWallet> {
    const { wallets, wallet: current } = await this.ensureCanteenWallets(
      tenantId,
      studentId,
      studentName,
      classSection
    );
    const updated = rechargeWallet(current, amount);
    await this.commitDomain(this.canteenWalletsByTenant, tenantId, 'canteen_wallets', {
      ...wallets,
      [studentId]: updated,
    });
    return { ...updated, allergenAlerts: [...updated.allergenAlerts] };
  }

  async updateCanteenLimit(
    tenantId: string,
    studentId: string,
    dailySpendLimit: number,
    studentName?: string,
    classSection?: string
  ): Promise<StudentCanteenWallet> {
    const { wallets, wallet: current } = await this.ensureCanteenWallets(
      tenantId,
      studentId,
      studentName,
      classSection
    );
    const updated: StudentCanteenWallet = {
      ...current,
      dailySpendLimit,
    };
    await this.commitDomain(this.canteenWalletsByTenant, tenantId, 'canteen_wallets', {
      ...wallets,
      [studentId]: updated,
    });
    return { ...updated, allergenAlerts: [...updated.allergenAlerts] };
  }

  async checkoutCanteenPurchase(
    tenantId: string,
    studentId: string,
    itemId: string,
    quantity: number
  ): Promise<{
    allowed: boolean;
    wallet: StudentCanteenWallet;
    transaction: CanteenTransaction;
    transactions: CanteenTransaction[];
    errorMessage?: string;
  }> {
    const item = CANTEEN_MENU.find((m) => m.id === itemId) || CANTEEN_MENU[0];
    const { wallets, wallet: current } = await this.ensureCanteenWallets(tenantId, studentId);
    const state = await this.getCanteenState(tenantId, studentId);
    const res = processCanteenPurchase(current, item, quantity);

    if (res.success) {
      await this.commitDomain(this.canteenWalletsByTenant, tenantId, 'canteen_wallets', {
        ...wallets,
        [studentId]: res.updatedWallet,
      });
    }
    const nextTxns = [res.transaction, ...state.transactions];
    await this.commitDomain(
      this.canteenTransactionsByTenant,
      tenantId,
      'canteen_transactions',
      nextTxns
    );
    return {
      allowed: res.success,
      wallet: { ...res.updatedWallet, allergenAlerts: [...res.updatedWallet.allergenAlerts] },
      transaction: res.transaction,
      transactions: nextTxns.map((t) => ({ ...t })),
      errorMessage: res.errorMessage,
    };
  }

  async getFacilityBookings(tenantId: string): Promise<FacilityReservation[]> {
    const list = await this.hydrateDomain(
      this.facilityBookingsByTenant,
      tenantId,
      'facility_bookings',
      () => structuredClone(INITIAL_FACILITY_BOOKINGS)
    );
    return list.map((b) => ({ ...b }));
  }

  async bookFacilitySlot(
    tenantId: string,
    payload: Omit<FacilityReservation, 'id' | 'status'>
  ): Promise<{ allowed: boolean; bookings: FacilityReservation[]; errorMessage?: string }> {
    const current = await this.getFacilityBookings(tenantId);
    const res = createFacilityReservation(current, {
      ...payload,
      id: `res-${Date.now()}`,
      status: 'CONFIRMED',
    });
    if (res.success) {
      await this.commitDomain(
        this.facilityBookingsByTenant,
        tenantId,
        'facility_bookings',
        res.updatedBookings
      );
    }
    return {
      allowed: res.success,
      bookings: (res.success ? res.updatedBookings : current).map((b) => ({ ...b })),
      errorMessage: res.errorMessage,
    };
  }

  // 9o. Fee Concessions, Behavior Discipline & Executive Approvals
  async getConcessionApplications(tenantId: string): Promise<FeeConcessionApplication[]> {
    const list = await this.hydrateDomain(
      this.concessionsByTenant,
      tenantId,
      'concessions',
      () => structuredClone(INITIAL_CONCESSION_APPLICATIONS)
    );
    return list.map((a) => ({ ...a }));
  }

  async applyFeeConcession(
    tenantId: string,
    payload: {
      admissionNumber: string;
      studentName: string;
      gradeClass: string;
      concessionType: ConcessionType;
      originalQuarterlyTuition: number;
      customPercent?: number;
      supportingDocDescription: string;
      autoApprove?: boolean;
      sanctionedBy?: string;
    }
  ): Promise<{ application: FeeConcessionApplication; applications: FeeConcessionApplication[] }> {
    const current = await this.getConcessionApplications(tenantId);
    const application = createConcessionApplication(payload);
    const next = [application, ...current];
    await this.commitDomain(this.concessionsByTenant, tenantId, 'concessions', next);
    return { application, applications: next.map((a) => ({ ...a })) };
  }

  async sanctionFeeConcession(
    tenantId: string,
    concessionId: string,
    sanctionedBy: string
  ): Promise<FeeConcessionApplication[]> {
    const current = await this.getConcessionApplications(tenantId);
    const updated = sanctionConcessionApplication(current, concessionId, sanctionedBy);
    await this.commitDomain(this.concessionsByTenant, tenantId, 'concessions', updated);
    return updated.map((a) => ({ ...a }));
  }

  async rejectFeeConcession(
    tenantId: string,
    concessionId: string,
    reason: string
  ): Promise<FeeConcessionApplication[]> {
    const current = await this.getConcessionApplications(tenantId);
    const updated = rejectConcessionApplication(current, concessionId, reason);
    await this.commitDomain(this.concessionsByTenant, tenantId, 'concessions', updated);
    return updated.map((a) => ({ ...a }));
  }

  async getBehaviorRecords(tenantId: string): Promise<BehaviorRecord[]> {
    const list = await this.hydrateDomain(
      this.behaviorRecordsByTenant,
      tenantId,
      'behavior_records',
      () => structuredClone(INITIAL_BEHAVIOR_RECORDS)
    );
    return list.map((b) => ({ ...b }));
  }

  async addBehaviorRecord(tenantId: string, record: BehaviorRecord): Promise<BehaviorRecord[]> {
    const current = await this.getBehaviorRecords(tenantId);
    const next = [record, ...current];
    await this.commitDomain(this.behaviorRecordsByTenant, tenantId, 'behavior_records', next);
    return next.map((b) => ({ ...b }));
  }

  async getApprovalTasks(tenantId: string): Promise<PortalApprovalTask[]> {
    const list = await this.hydrateDomain(
      this.approvalTasksByTenant,
      tenantId,
      'approval_tasks',
      (): PortalApprovalTask[] => [
        {
          id: 'task-101',
          module: 'fee_concession',
          title: 'Merit-Cum-Means 50% Concession',
          applicantName: 'Devansh Verma (Class 10A)',
          applicantRole: 'Parent: Smt. Sunita Verma',
          department: 'Fee Accounts',
          requestDate: '2026-11-26',
          priority: 'high',
          summary:
            'State-level Science Olympiad 1st Rank; single parent annual income < ₹2.5L certificate verified.',
          amountOrDays: '₹9,750 / Term',
          currentStep: 2,
          totalSteps: 2,
          status: 'pending',
        },
        {
          id: 'task-102',
          module: 'leave',
          title: 'Medical Leave Application (4 Days)',
          applicantName: 'Dr. Ramesh Sharma',
          applicantRole: 'PGT Physics / HOD',
          department: 'Academics',
          requestDate: '2026-11-26',
          priority: 'urgent',
          summary: 'Viral pneumonia recovery; arrangement periods assigned cleanly.',
          amountOrDays: '4 Days (Nov 27 - Nov 30)',
          currentStep: 1,
          totalSteps: 2,
          status: 'pending',
        },
        {
          id: 'task-103',
          module: 'indent',
          title: 'Robotics Lab Components Procurement',
          applicantName: 'Er. Sandeep Mittal',
          applicantRole: 'ATL In-Charge',
          department: 'Atal Tinkering Lab',
          requestDate: '2026-11-25',
          priority: 'normal',
          summary:
            'Procurement of 10 Arduino Uno kits, sensors & servo motors for inter-school robotics fest.',
          amountOrDays: '₹14,500',
          currentStep: 1,
          totalSteps: 2,
          status: 'pending',
        },
        {
          id: 'task-104',
          module: 'transfer_certificate',
          title: 'Transfer Certificate Clearance & Sign-off',
          applicantName: 'Rohan Mehra (Adm #DPGA/2024/091)',
          applicantRole: 'Student (Class 9B)',
          department: 'Student Registry',
          requestDate: '2026-11-25',
          priority: 'normal',
          summary:
            'Parent transfer to Bengaluru (Defence Officer); all 5 department no-dues clearances verified.',
          amountOrDays: 'UDISE+ PEN: 2049182',
          currentStep: 2,
          totalSteps: 2,
          status: 'pending',
        },
        {
          id: 'task-099',
          module: 'leave',
          title: 'Casual Leave (1 Day)',
          applicantName: 'Kavita Joshi',
          applicantRole: 'Primary Teacher (Grade 3)',
          department: 'Academics',
          requestDate: '2026-11-24',
          priority: 'normal',
          summary: 'Family emergency; substitute teacher assigned.',
          amountOrDays: '1 Day',
          currentStep: 1,
          totalSteps: 1,
          status: 'approved',
          decisionRemarks: 'Approved as per casual leave eligibility.',
          decidedAt: '2026-11-24 14:30',
        },
        {
          id: 'task-098',
          module: 'indent',
          title: 'Sports Day Trophies & Medals Batch',
          applicantName: 'Coach Balwant Singh',
          applicantRole: 'Physical Education Director',
          department: 'Sports & Athletics',
          requestDate: '2026-11-23',
          priority: 'high',
          summary: 'Custom engraved medals for Annual Sports Meet 2026.',
          amountOrDays: '₹32,000',
          currentStep: 2,
          totalSteps: 2,
          status: 'approved',
          decisionRemarks: 'Approved under Sports & Cultural Annual Cap.',
          decidedAt: '2026-11-23 16:15',
        },
      ]
    );
    return list.map((t) => ({ ...t }));
  }

  async decideApprovalTask(
    tenantId: string,
    taskId: string,
    action: 'approve' | 'reject',
    remarks?: string
  ): Promise<{ task: PortalApprovalTask | null; tasks: PortalApprovalTask[] }> {
    const current = await this.getApprovalTasks(tenantId);
    let updatedTask: PortalApprovalTask | null = null;
    const next = current.map((t) => {
      if (t.id !== taskId) return t;
      updatedTask = {
        ...t,
        status: action === 'approve' ? 'approved' : 'rejected',
        decisionRemarks: remarks?.trim() || (action === 'approve' ? 'Approved by Executive Desk' : 'Rejected by Executive Desk'),
        decidedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      };
      return updatedTask;
    });
    await this.commitDomain(this.approvalTasksByTenant, tenantId, 'approval_tasks', next);
    return { task: updatedTask, tasks: next.map((t) => ({ ...t })) };
  }

  // 9p. CBSE Syllabus & Lesson Plans
  async getSyllabusState(
    tenantId: string
  ): Promise<{ units: SyllabusUnit[]; lessonPlans: LessonPlan[] }> {
    const units = await this.hydrateDomain(
      this.syllabusUnitsByTenant,
      tenantId,
      'syllabus_units',
      () => structuredClone(INITIAL_CBSE_SYLLABUS)
    );
    const lessonPlans = await this.hydrateDomain(
      this.lessonPlansByTenant,
      tenantId,
      'lesson_plans',
      (): LessonPlan[] => [
        {
          id: 'lp-01',
          unitId: 'syl-phy-04',
          topic: 'LCR Series Circuit Resonance & Quality Factor (Q)',
          plannedDate: '2026-11-26',
          learningObjectives:
            'Students will derive resonance frequency ω₀ = 1/√(LC) and analyze sharp impedance drop in series AC circuits.',
          pedagogicalApproach:
            'Inquiry-based laboratory simulation using PhET interactive AC circuit builder.',
          teachingAids: 'Interactive Smartboard, Digital Oscilloscope, LCR component kit.',
          status: 'APPROVED',
        },
        {
          id: 'lp-02',
          unitId: 'syl-mat-03',
          topic: 'Applications of Derivatives — Rate of Change & Maxima Minima',
          plannedDate: '2026-11-27',
          learningObjectives:
            'Students will construct optimization models for maximum volume containers under fixed surface area constraints.',
          pedagogicalApproach:
            'Problem-solving collaborative groups using real-world packaging case studies.',
          teachingAids: 'Graphing calculators, 3D cardboard templates.',
          status: 'APPROVED',
        },
      ]
    );
    return {
      units: units.map((u) => ({ ...u, nepCompetencies: [...u.nepCompetencies] })),
      lessonPlans: lessonPlans.map((lp) => ({ ...lp })),
    };
  }

  async incrementSyllabusPeriod(
    tenantId: string,
    unitId: string
  ): Promise<{ units: SyllabusUnit[] }> {
    const state = await this.getSyllabusState(tenantId);
    const nextUnits = state.units.map((u) => {
      if (u.id !== unitId) return u;
      const nextCompleted = Math.min(u.allocatedPeriods, u.completedPeriods + 1);
      const isDone = nextCompleted === u.allocatedPeriods;
      return {
        ...u,
        completedPeriods: nextCompleted,
        status: isDone
          ? ('COMPLETED' as const)
          : u.status === 'LAGGING' && nextCompleted >= u.allocatedPeriods * 0.9
          ? ('IN_PROGRESS' as const)
          : u.status,
      };
    });
    await this.commitDomain(this.syllabusUnitsByTenant, tenantId, 'syllabus_units', nextUnits);
    return { units: nextUnits.map((u) => ({ ...u, nepCompetencies: [...u.nepCompetencies] })) };
  }

  async createLessonPlanRecord(
    tenantId: string,
    payload: Omit<LessonPlan, 'id'>
  ): Promise<{ plan: LessonPlan; lessonPlans: LessonPlan[] }> {
    const state = await this.getSyllabusState(tenantId);
    const plan: LessonPlan = {
      id: `lp-${Date.now()}`,
      ...payload,
    };
    const nextPlans = [plan, ...state.lessonPlans];
    await this.commitDomain(this.lessonPlansByTenant, tenantId, 'lesson_plans', nextPlans);
    return { plan, lessonPlans: nextPlans.map((lp) => ({ ...lp })) };
  }

  async approveLessonPlanRecord(
    tenantId: string,
    planId: string
  ): Promise<{ lessonPlans: LessonPlan[] }> {
    const state = await this.getSyllabusState(tenantId);
    const nextPlans = state.lessonPlans.map((lp) =>
      lp.id === planId ? { ...lp, status: 'APPROVED' as const } : lp
    );
    await this.commitDomain(this.lessonPlansByTenant, tenantId, 'lesson_plans', nextPlans);
    return { lessonPlans: nextPlans.map((lp) => ({ ...lp })) };
  }

  // 9q. POCSO Safety & Confidential Reporting
  async getSafetyIncidents(tenantId: string): Promise<SafetyIncidentReport[]> {
    const list = await this.hydrateDomain(
      this.safetyIncidentsByTenant,
      tenantId,
      'safety_incidents',
      () => structuredClone(INITIAL_SAFETY_INCIDENTS)
    );
    return list.map((r) => ({ ...r }));
  }

  async fileSafetyIncidentRecord(
    tenantId: string,
    payload: {
      incidentType: SafetyIncidentType;
      severity: IncidentSeverity;
      isAnonymous?: boolean;
      complainantName?: string;
      complainantRole?: 'PARENT' | 'TEACHER' | 'STUDENT' | 'ANONYMOUS';
      studentAffectedName?: string;
      incidentDate: string;
      incidentLocation: string;
      narrativeDescription: string;
    }
  ): Promise<{ report: SafetyIncidentReport; incidents: SafetyIncidentReport[] }> {
    const current = await this.getSafetyIncidents(tenantId);
    const report = fileSafetyIncident(payload);
    const next = [report, ...current];
    await this.commitDomain(this.safetyIncidentsByTenant, tenantId, 'safety_incidents', next);
    return { report, incidents: next.map((r) => ({ ...r })) };
  }

  async resolveSafetyIncidentRecord(
    tenantId: string,
    incidentId: string,
    notes: string
  ): Promise<{ incidents: SafetyIncidentReport[] }> {
    const current = await this.getSafetyIncidents(tenantId);
    const updated = updateIncidentStatus(
      current,
      incidentId,
      'ACTION_TAKEN_RESOLVED',
      notes
    );
    await this.commitDomain(this.safetyIncidentsByTenant, tenantId, 'safety_incidents', updated);
    return { incidents: updated.map((r) => ({ ...r })) };
  }

  // 9r. Campus Visitor Gate & Student Early Exits
  async getSecurityGateState(
    tenantId: string
  ): Promise<{ visitors: VisitorPass[]; gatepasses: StudentEarlyGatepass[] }> {
    const visitors = await this.hydrateDomain(
      this.visitorPassesByTenant,
      tenantId,
      'visitor_passes',
      (): VisitorPass[] => [
        {
          passId: 'VP-101',
          badgeNumber: 'VIS-402',
          visitorName: 'Rajesh Kulkarni',
          visitorPhone: '+91 98110 99887',
          visitorType: 'PARENT',
          purpose: 'Meeting Class Teacher regarding Olympiad preparation',
          hostName: 'Mrs. Sunita Deshmukh',
          hostDepartment: 'Mathematics Department',
          vehicleNumber: 'DL-3C-AS-4012',
          checkInTime: '2026-11-25T09:30:00+05:30',
          status: 'CHECKED_IN',
        },
        {
          passId: 'VP-102',
          badgeNumber: 'VIS-403',
          visitorName: 'Dr. Alok Verma',
          visitorPhone: '+91 98200 44332',
          visitorType: 'GOVT_INSPECTOR',
          purpose: 'Directorate of Education Safety & Fire Audit',
          hostName: 'Dr. Rajeshwar Sharma',
          hostDepartment: 'Principal Office',
          vehicleNumber: 'DL-1C-ZZ-1001',
          checkInTime: '2026-11-25T10:00:00+05:30',
          status: 'CHECKED_IN',
        },
        {
          passId: 'VP-103',
          badgeNumber: 'VIS-401',
          visitorName: 'Sunil Sharma',
          visitorPhone: '+91 98112 33445',
          visitorType: 'VENDOR',
          purpose: 'Science Lab Glassware Delivery',
          hostName: 'Mr. Arvind Joshi',
          hostDepartment: 'Science Laboratories',
          vehicleNumber: 'HR-26-AB-9922',
          checkInTime: '2026-11-25T08:45:00+05:30',
          checkOutTime: '2026-11-25T09:20:00+05:30',
          status: 'CHECKED_OUT',
        },
      ]
    );

    const gatepasses = await this.hydrateDomain(
      this.earlyGatepassesByTenant,
      tenantId,
      'early_gatepasses',
      (): StudentEarlyGatepass[] => [
        {
          gatepassId: 'GP-8912',
          studentId: 'enr-aarav',
          studentName: 'Aarav Sharma',
          gradeSection: 'Grade 10-A',
          admissionNo: 'DPGA/2021/1042',
          reason: 'DOCTOR_APPOINTMENT',
          detailedCause: 'Pre-scheduled dental orthodontic consultation',
          guardianName: 'Rajesh Sharma',
          guardianRelation: 'Father',
          guardianPhone: '+91 98110 12345',
          authorizedByTeacher: 'Mrs. Sunita Deshmukh (Class Teacher)',
          authorizedByPrincipal: true,
          issuedAt: '2026-11-25T11:00:00+05:30',
          status: 'ISSUED_PENDING_EXIT',
          securityGuardOnDuty: 'Head Guard Baljit Singh (Gate 1)',
        },
      ]
    );

    return {
      visitors: visitors.map((v) => ({ ...v })),
      gatepasses: gatepasses.map((g) => ({ ...g })),
    };
  }

  async createVisitorPassRecord(
    tenantId: string,
    payload: {
      visitorName: string;
      visitorPhone: string;
      visitorType: VisitorType;
      purpose: string;
      hostName: string;
      hostDepartment: string;
      vehicleNumber?: string;
    }
  ): Promise<{ pass: VisitorPass; visitors: VisitorPass[] }> {
    const state = await this.getSecurityGateState(tenantId);
    const pass = createVisitorPass(payload);
    const next = [pass, ...state.visitors];
    await this.commitDomain(this.visitorPassesByTenant, tenantId, 'visitor_passes', next);
    return { pass, visitors: next.map((v) => ({ ...v })) };
  }

  async checkoutVisitorRecord(
    tenantId: string,
    passId: string
  ): Promise<{ visitors: VisitorPass[] }> {
    const state = await this.getSecurityGateState(tenantId);
    const next = state.visitors.map((v) =>
      v.passId === passId
        ? { ...v, status: 'CHECKED_OUT' as const, checkOutTime: new Date().toISOString() }
        : v
    );
    await this.commitDomain(this.visitorPassesByTenant, tenantId, 'visitor_passes', next);
    return { visitors: next.map((v) => ({ ...v })) };
  }

  async issueEarlyGatepassRecord(
    tenantId: string,
    payload: {
      studentId: string;
      studentName: string;
      gradeSection: string;
      admissionNo: string;
      reason: ExitReason;
      detailedCause: string;
      guardianName: string;
      guardianRelation: string;
      guardianPhone: string;
      authorizedByTeacher: string;
    }
  ): Promise<{ gatepass: StudentEarlyGatepass; gatepasses: StudentEarlyGatepass[] }> {
    const state = await this.getSecurityGateState(tenantId);
    const gatepass = issueStudentEarlyGatepass(payload);
    const next = [gatepass, ...state.gatepasses];
    await this.commitDomain(this.earlyGatepassesByTenant, tenantId, 'early_gatepasses', next);
    return { gatepass, gatepasses: next.map((g) => ({ ...g })) };
  }

  async confirmGatepassExitRecord(
    tenantId: string,
    gatepassId: string
  ): Promise<{ gatepasses: StudentEarlyGatepass[] }> {
    const state = await this.getSecurityGateState(tenantId);
    const next = state.gatepasses.map((g) =>
      g.gatepassId === gatepassId ? confirmStudentExit(g) : g
    );
    await this.commitDomain(this.earlyGatepassesByTenant, tenantId, 'early_gatepasses', next);
    return { gatepasses: next.map((g) => ({ ...g })) };
  }

  // 9s. Student No-Dues Clearance Matrix
  async getNoDuesClearances(tenantId: string): Promise<StudentClearanceRecord[]> {
    const list = await this.hydrateDomain(
      this.noDuesClearancesByTenant,
      tenantId,
      'no_dues_clearances',
      (): StudentClearanceRecord[] => [
        {
          clearanceId: 'ND-2026-001',
          studentId: 'enr-aarav',
          studentName: 'Aarav Sharma',
          admissionNo: 'DPGA/2021/1042',
          gradeSection: 'Class 10-A',
          fatherName: 'Rajesh Sharma',
          applicationDate: '2026-11-20T10:00:00+05:30',
          withdrawalReason: 'Parent corporate transfer to Bengaluru HQ',
          departments: {
            LIBRARY: {
              department: 'LIBRARY',
              departmentName: 'Library Desk',
              status: 'APPROVED_CLEAR',
              duesAmountINR: 0,
              unreturnedItems: [],
              signatoryStaff: 'Mrs. Neha Chawla',
              signedAt: '2026-11-21T11:00:00+05:30',
              remarks: 'All 3 borrowed titles returned; zero library fines.',
            },
            ACCOUNTS_FEES: {
              department: 'ACCOUNTS_FEES',
              departmentName: 'Fee Accounts',
              status: 'APPROVED_CLEAR',
              duesAmountINR: 0,
              unreturnedItems: [],
              signatoryStaff: 'Mr. Rajesh Verma',
              signedAt: '2026-11-22T14:30:00+05:30',
              remarks: 'All 4 quarters tuition and transport fees cleared.',
            },
            LABORATORIES: {
              department: 'LABORATORIES',
              departmentName: 'Science Labs',
              status: 'APPROVED_CLEAR',
              duesAmountINR: 0,
              unreturnedItems: [],
              signatoryStaff: 'Dr. Vivek Saxena',
              signedAt: '2026-11-22T16:00:00+05:30',
              remarks: 'Physics/Chemistry optical kits checked; no breakages.',
            },
            SPORTS_HOSTEL: {
              department: 'SPORTS_HOSTEL',
              departmentName: 'Sports Wing',
              status: 'APPROVED_CLEAR',
              duesAmountINR: 0,
              unreturnedItems: [],
              signatoryStaff: 'Coach R. Rathore',
              signedAt: '2026-11-23T09:15:00+05:30',
              remarks: 'Athletic kit and basketball jersey accounted for.',
            },
          },
          overallStatus: 'CLEARED_READY_FOR_TC',
          authorizedForTcGeneration: true,
          tcCertificateNumber: 'TC-CBSE-2026-1042',
        },
        {
          clearanceId: 'ND-2026-002',
          studentId: 'enr-rohan',
          studentName: 'Rohan Mehra',
          admissionNo: 'DPGA/2021/1045',
          gradeSection: 'Class 10-A',
          fatherName: 'Deepak Mehra',
          applicationDate: '2026-11-22T11:30:00+05:30',
          withdrawalReason: 'Relocation to international schooling',
          departments: {
            LIBRARY: {
              department: 'LIBRARY',
              departmentName: 'Library Desk',
              status: 'BLOCKED_WITH_DUES',
              duesAmountINR: 120,
              unreturnedItems: ['NCERT Exemplar Class 10 Math'],
              signatoryStaff: 'Mrs. Neha Chawla',
              signedAt: '2026-11-23T10:00:00+05:30',
              remarks: '1 title overdue by 24 days (fine ₹120). Book not yet handed in.',
            },
            ACCOUNTS_FEES: {
              department: 'ACCOUNTS_FEES',
              departmentName: 'Fee Accounts',
              status: 'APPROVED_CLEAR',
              duesAmountINR: 0,
              unreturnedItems: [],
              signatoryStaff: 'Mr. Rajesh Verma',
              signedAt: '2026-11-23T15:00:00+05:30',
              remarks: 'Tuition paid in full.',
            },
            LABORATORIES: {
              department: 'LABORATORIES',
              departmentName: 'Science Labs',
              status: 'PENDING_REVIEW',
              duesAmountINR: 0,
              unreturnedItems: [],
              signatoryStaff: 'Dr. Vivek Saxena',
              remarks: 'Chemistry locker inspection pending.',
            },
            SPORTS_HOSTEL: {
              department: 'SPORTS_HOSTEL',
              departmentName: 'Sports Wing',
              status: 'APPROVED_CLEAR',
              duesAmountINR: 0,
              unreturnedItems: [],
              signatoryStaff: 'Coach R. Rathore',
              signedAt: '2026-11-24T08:30:00+05:30',
              remarks: 'No kit outstanding.',
            },
          },
          overallStatus: 'ACTION_REQUIRED_DUES_PENDING',
          authorizedForTcGeneration: false,
        },
      ]
    );
    return list.map((c) => structuredClone(c));
  }

  async initiateNoDuesClearanceRecord(
    tenantId: string,
    data: {
      studentId: string;
      studentName: string;
      admissionNo: string;
      gradeSection: string;
      fatherName: string;
      withdrawalReason: string;
    }
  ): Promise<{ created: StudentClearanceRecord; clearances: StudentClearanceRecord[] }> {
    const current = await this.getNoDuesClearances(tenantId);
    const created = initiateNoDuesApplication(data);
    const next = [created, ...current];
    await this.commitDomain(this.noDuesClearancesByTenant, tenantId, 'no_dues_clearances', next);
    return { created: structuredClone(created), clearances: next.map((c) => structuredClone(c)) };
  }

  async grantNoDuesDepartmentClearance(
    tenantId: string,
    clearanceId: string,
    dept: DepartmentKey
  ): Promise<{ clearances: StudentClearanceRecord[] }> {
    const current = await this.getNoDuesClearances(tenantId);
    const next = current.map((c) =>
      c.clearanceId === clearanceId
        ? updateDepartmentClearance(
            c,
            dept,
            'APPROVED_CLEAR',
            0,
            [],
            'All liabilities cleared and signed off.'
          )
        : c
    );
    await this.commitDomain(this.noDuesClearancesByTenant, tenantId, 'no_dues_clearances', next);
    return { clearances: next.map((c) => structuredClone(c)) };
  }

  // 9t. Staff Biometric Attendance & Teacher CPD Tracking
  async getStaffAttendanceLogs(tenantId: string): Promise<StaffAttendanceRecord[]> {
    const list = await this.hydrateDomain(
      this.staffAttendanceByTenant,
      tenantId,
      'staff_attendance',
      () => structuredClone(INITIAL_STAFF_ATTENDANCE_LOGS)
    );
    return list.map((l) => ({ ...l }));
  }

  async recordStaffAttendancePunch(
    tenantId: string,
    params: {
      staffId: string;
      staffName: string;
      department: string;
      designation: string;
      date: string;
      punchTime24: string;
      terminalType: TerminalType;
      gpsCoords?: { lat: number; lng: number };
    }
  ): Promise<{ record: StaffAttendanceRecord; logs: StaffAttendanceRecord[] }> {
    const current = await this.getStaffAttendanceLogs(tenantId);
    const record = processStaffPunch(params);
    const next = [record, ...current.filter((l) => l.staffId !== record.staffId || l.date !== record.date)];
    await this.commitDomain(this.staffAttendanceByTenant, tenantId, 'staff_attendance', next);
    return { record: { ...record }, logs: next.map((l) => ({ ...l })) };
  }

  async getCpdRecords(tenantId: string): Promise<CpdTrainingRecord[]> {
    const list = await this.hydrateDomain(
      this.cpdRecordsByTenant,
      tenantId,
      'cpd_records',
      () => structuredClone(INITIAL_CPD_RECORDS)
    );
    return list.map((r) => ({ ...r }));
  }

  async submitCpdRecord(
    tenantId: string,
    params: {
      teacherId: string;
      teacherName: string;
      designation: string;
      programTitle: string;
      organizingAgency: CpdAgencyType;
      theme: CpdTheme;
      completionDate: string;
      durationHours: number;
      certificateNumber: string;
    }
  ): Promise<{ created: CpdTrainingRecord; records: CpdTrainingRecord[] }> {
    const current = await this.getCpdRecords(tenantId);
    const created = logCpdTraining(params);
    const next = [created, ...current];
    await this.commitDomain(this.cpdRecordsByTenant, tenantId, 'cpd_records', next);
    return { created: { ...created }, records: next.map((r) => ({ ...r })) };
  }

  async verifyCpdRecord(
    tenantId: string,
    recordId: string,
    decision: 'VERIFIED_BY_PRINCIPAL' | 'REJECTED',
    remarks?: string
  ): Promise<{ records: CpdTrainingRecord[] }> {
    const current = await this.getCpdRecords(tenantId);
    const next = verifyCpdTraining(current, recordId, decision, remarks);
    await this.commitDomain(this.cpdRecordsByTenant, tenantId, 'cpd_records', next);
    return { records: next.map((r) => ({ ...r })) };
  }

  // 9u. Hostel Boarding, Bed Allocations & Night Curfew Roll Call
  async getHostelState(tenantId: string): Promise<{
    wings: HostelWing[];
    rooms: DormRoom[];
    rollCall: NightRollCallRecord[];
  }> {
    const [wings, rooms, rollCall] = await Promise.all([
      this.hydrateDomain(this.hostelWingsByTenant, tenantId, 'hostel_wings', () =>
        structuredClone(INITIAL_HOSTEL_WINGS)
      ),
      this.hydrateDomain(this.dormRoomsByTenant, tenantId, 'dorm_rooms', () =>
        structuredClone(INITIAL_DORM_ROOMS)
      ),
      this.hydrateDomain(this.nightRollCallByTenant, tenantId, 'night_roll_call', () =>
        structuredClone(INITIAL_NIGHT_ROLL_CALL)
      ),
    ]);
    return {
      wings: wings.map((w) => ({ ...w })),
      rooms: rooms.map((r) => structuredClone(r)),
      rollCall: rollCall.map((rc) => ({ ...rc })),
    };
  }

  async updateHostelRollCallRecord(
    tenantId: string,
    recordId: string,
    status: NightRollCallRecord['status']
  ): Promise<{ rollCall: NightRollCallRecord[]; updatedName?: string }> {
    const state = await this.getHostelState(tenantId);
    let updatedName: string | undefined;
    const next = state.rollCall.map((r) => {
      if (r.id !== recordId) return r;
      updatedName = r.studentName;
      return {
        ...r,
        status,
        checkInTime:
          status === 'PRESENT'
            ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '—',
      };
    });
    await this.commitDomain(this.nightRollCallByTenant, tenantId, 'night_roll_call', next);
    return { rollCall: next.map((rc) => ({ ...rc })), updatedName };
  }

  async allotHostelBedRecord(
    tenantId: string,
    payload: {
      studentName: string;
      classSection: string;
      roomId: string;
    }
  ): Promise<{
    allowed: boolean;
    errorMessage?: string;
    bedNumber?: number;
    roomNumber?: string;
    wings: HostelWing[];
    rooms: DormRoom[];
    rollCall: NightRollCallRecord[];
  }> {
    const state = await this.getHostelState(tenantId);
    const targetRoom = state.rooms.find((r) => r.id === payload.roomId);
    if (!targetRoom || !canAllotBedInRoom(targetRoom)) {
      return {
        allowed: false,
        errorMessage: 'Selected room is already at full capacity.',
        ...state,
      };
    }

    const nextBedNumber = targetRoom.allottedStudents.length + 1;
    const newStudent = {
      studentId: `std-${Date.now()}`,
      studentName: payload.studentName.trim(),
      classSection: payload.classSection.trim() || '11-A',
      bedNumber: nextBedNumber,
    };

    const nextRooms = state.rooms.map((r) =>
      r.id === payload.roomId
        ? { ...r, allottedStudents: [...r.allottedStudents, newStudent] }
        : r
    );
    const nextWings = state.wings.map((w) =>
      w.id === targetRoom.wingId ? { ...w, occupiedBeds: w.occupiedBeds + 1 } : w
    );
    const newRollCall: NightRollCallRecord = {
      id: `rc-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      studentId: newStudent.studentId,
      studentName: newStudent.studentName,
      roomNumber: targetRoom.roomNumber,
      status: 'PRESENT',
      checkInTime: '21:00',
    };
    const nextRollCall = [newRollCall, ...state.rollCall];

    await Promise.all([
      this.commitDomain(this.dormRoomsByTenant, tenantId, 'dorm_rooms', nextRooms),
      this.commitDomain(this.hostelWingsByTenant, tenantId, 'hostel_wings', nextWings),
      this.commitDomain(this.nightRollCallByTenant, tenantId, 'night_roll_call', nextRollCall),
    ]);

    return {
      allowed: true,
      bedNumber: nextBedNumber,
      roomNumber: targetRoom.roomNumber,
      wings: nextWings.map((w) => ({ ...w })),
      rooms: nextRooms.map((r) => structuredClone(r)),
      rollCall: nextRollCall.map((rc) => ({ ...rc })),
    };
  }

  // 9v. CBSE Question Bank & Student CBT Attempts
  async getQuestionBank(tenantId: string): Promise<BankQuestion[]> {
    const list = await this.hydrateDomain(
      this.questionBankByTenant,
      tenantId,
      'question_bank',
      () => structuredClone(INITIAL_QUESTION_BANK)
    );
    return list.map((q) => structuredClone(q));
  }

  async addBankQuestion(
    tenantId: string,
    payload: {
      subjectCode?: string;
      subjectName?: string;
      grade?: number;
      chapter: string;
      questionType: QuestionType;
      cognitiveLevel: CognitiveLevel;
      questionText: string;
      answerScheme: string;
      marks: number;
    }
  ): Promise<{ created: BankQuestion; questions: BankQuestion[] }> {
    const current = await this.getQuestionBank(tenantId);
    const created: BankQuestion = {
      id: `q-${Date.now()}`,
      subjectCode: payload.subjectCode || '041',
      subjectName: payload.subjectName || 'Mathematics Standard',
      grade: payload.grade ?? 12,
      chapter: payload.chapter.trim(),
      questionType: payload.questionType,
      cognitiveLevel: payload.cognitiveLevel,
      questionText: payload.questionText.trim(),
      answerScheme: payload.answerScheme.trim(),
      marks: payload.marks,
    };
    const next = [...current, created];
    await this.commitDomain(this.questionBankByTenant, tenantId, 'question_bank', next);
    return {
      created: structuredClone(created),
      questions: next.map((q) => structuredClone(q)),
    };
  }

  async getLatestCbtResult(
    tenantId: string,
    studentKey: string
  ): Promise<CbtEvaluationResult | null> {
    const map = await this.hydrateDomain(
      this.cbtAttemptsByTenant,
      tenantId,
      'cbt_attempts',
      () => ({})
    );
    const existing = map[studentKey];
    return existing ? structuredClone(existing) : null;
  }

  async submitCbtAttempt(
    tenantId: string,
    studentKey: string,
    answers: Record<string, string>
  ): Promise<CbtEvaluationResult> {
    const result = evaluateCbtSubmission(SAMPLE_CBSE_EXAM, answers);
    const map = await this.hydrateDomain(
      this.cbtAttemptsByTenant,
      tenantId,
      'cbt_attempts',
      () => ({})
    );
    const next = { ...map, [studentKey]: structuredClone(result) };
    await this.commitDomain(this.cbtAttemptsByTenant, tenantId, 'cbt_attempts', next);
    return structuredClone(result);
  }

  // 9w. Automated SMS/WhatsApp Dispatch Gateway & Parent Homework Sign-Offs
  async getDispatchLogs(tenantId: string): Promise<DispatchRecord[]> {
    const list = await this.hydrateDomain(
      this.dispatchLogsByTenant,
      tenantId,
      'dispatch_logs',
      () => structuredClone(INITIAL_DISPATCH_LOGS)
    );
    return list.map((d) => ({ ...d }));
  }

  private async deliverToCarrierGateway(record: DispatchRecord): Promise<DispatchRecord> {
    const gatewayUrl = process.env.SMS_GATEWAY_URL?.trim();
    const token = process.env.MSG91_AUTH_KEY?.trim() || process.env.WHATSAPP_CLOUD_TOKEN?.trim();

    if (!gatewayUrl && !token) {
      return { ...record, status: 'QUEUED', deliveryLatencyMs: 0 };
    }

    if (!gatewayUrl) {
      return { ...record, status: 'SENT' };
    }

    const startedAt = Date.now();
    try {
      const response = await fetch(gatewayUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          channel: record.channel,
          to: record.recipientPhone,
          message: record.content,
          dltTemplateId: record.dltTemplateId,
        }),
      });
      const latencyMs = Math.max(1, Date.now() - startedAt);
      return {
        ...record,
        status: response.ok ? 'SENT' : 'FAILED',
        deliveryLatencyMs: latencyMs,
      };
    } catch {
      return {
        ...record,
        status: 'FAILED',
        deliveryLatencyMs: Math.max(1, Date.now() - startedAt),
      };
    }
  }

  async sendManualDispatchRecord(
    tenantId: string,
    payload: {
      channel: DispatchChannel;
      recipientPhone: string;
      recipientName: string;
      studentName: string;
      content: string;
    }
  ): Promise<{ created: DispatchRecord; logs: DispatchRecord[] }> {
    const current = await this.getDispatchLogs(tenantId);
    const now = new Date();
    const timeStr = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const draft: DispatchRecord = {
      id: `manual-${Date.now()}`,
      triggerType: 'EMERGENCY_WEATHER_CLOSURE',
      channel: payload.channel,
      recipientName: payload.recipientName.trim() || 'Guardian',
      recipientPhone: payload.recipientPhone.trim(),
      studentName: payload.studentName.trim() || 'Student',
      content: payload.content.trim(),
      dltTemplateId: 'DLT-TE-MANUAL-TRANSACTIONAL',
      status: 'QUEUED',
      dispatchedAt: timeStr,
      deliveryLatencyMs: 0,
    };
    const created = await this.deliverToCarrierGateway(draft);
    const next = [created, ...current];
    await this.commitDomain(this.dispatchLogsByTenant, tenantId, 'dispatch_logs', next);
    return { created: { ...created }, logs: next.map((d) => ({ ...d })) };
  }

  async triggerAutomatedDispatchBatch(
    tenantId: string,
    triggerType: DispatchTriggerType,
    entries: {
      name: string;
      phone: string;
      studentName: string;
      customData?: Record<string, string>;
    }[]
  ): Promise<{ created: DispatchRecord[]; logs: DispatchRecord[] }> {
    const current = await this.getDispatchLogs(tenantId);
    const normalizedEntries = entries.map((entry) => ({
      ...entry,
      customData: entry.customData ?? {},
    }));
    const drafts = triggerAutomatedBatch(triggerType, normalizedEntries);
    const created = await Promise.all(drafts.map((rec) => this.deliverToCarrierGateway(rec)));
    const next = [...created, ...current];
    await this.commitDomain(this.dispatchLogsByTenant, tenantId, 'dispatch_logs', next);
    return {
      created: created.map((d) => ({ ...d })),
      logs: next.map((d) => ({ ...d })),
    };
  }

  async getHomeworkSignOffState(
    tenantId: string,
    childId: string
  ): Promise<{ signedAt: string | null; acknowledgedIds: string[] }> {
    const map = await this.hydrateDomain(
      this.homeworkSignOffsByTenant,
      tenantId,
      'homework_signoffs',
      () => ({})
    );
    const existing = map[childId];
    if (!existing) {
      return { signedAt: null, acknowledgedIds: [] };
    }
    return {
      signedAt: existing.signedAt,
      acknowledgedIds: [...existing.acknowledgedIds],
    };
  }

  async acknowledgeParentHomework(
    tenantId: string,
    childId: string,
    homeworkId?: string
  ): Promise<{ signedAt: string | null; acknowledgedIds: string[] }> {
    const map = await this.hydrateDomain(
      this.homeworkSignOffsByTenant,
      tenantId,
      'homework_signoffs',
      () => ({})
    );
    const existing = map[childId] || { signedAt: null, acknowledgedIds: [] };
    if (homeworkId) {
      const nextIds = Array.from(new Set([...existing.acknowledgedIds, homeworkId]));
      const updated = { signedAt: existing.signedAt, acknowledgedIds: nextIds };
      await this.commitDomain(this.homeworkSignOffsByTenant, tenantId, 'homework_signoffs', {
        ...map,
        [childId]: updated,
      });
      return { signedAt: updated.signedAt, acknowledgedIds: [...updated.acknowledgedIds] };
    }

    const hwIds = (await this.getHomeworkAssignments(tenantId)).map((h) => h.id);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const signedAt = `Today at ${time}`;
    const updated = {
      signedAt,
      acknowledgedIds: Array.from(new Set([...existing.acknowledgedIds, ...hwIds])),
    };
    await this.commitDomain(this.homeworkSignOffsByTenant, tenantId, 'homework_signoffs', {
      ...map,
      [childId]: updated,
    });
    return { signedAt: updated.signedAt, acknowledgedIds: [...updated.acknowledgedIds] };
  }

  // 9x. Institutional Profile Settings & RFID Campus Gate Stream
  async getSchoolSettings(tenantId: string): Promise<PortalSchoolSettings> {
    const settings = await this.hydrateDomain(
      this.schoolSettingsByTenant,
      tenantId,
      'school_settings',
      () => {
        const tenant = this.tenants.find((t) => t.id === tenantId || t.slug === tenantId);
        return {
          schoolName: tenant?.name || 'Delhi Public Global Academy',
          affiliation: 'CBSE (Central Board of Secondary Education)',
          affiliationNo: '2130842',
          schoolCode: '08412',
          email: 'contact@dpga.edu.in',
          phone: '+91 11 4982 0000',
          address: 'Sector 4, Vasant Kunj, Institutional Area, New Delhi - 110070',
          principalName: 'Dr. Rajeshwar Sharma, Ph.D.',
          motto: 'Service Before Self • तमसो मा ज्योतिर्गमय',
          lastRolloverSummary: null,
        };
      }
    );
    return structuredClone(settings);
  }

  async saveSchoolSettings(
    tenantId: string,
    patch: Partial<PortalSchoolSettings>
  ): Promise<PortalSchoolSettings> {
    const current = await this.getSchoolSettings(tenantId);
    const updated: PortalSchoolSettings = {
      ...current,
      ...patch,
    };
    await this.commitDomain(this.schoolSettingsByTenant, tenantId, 'school_settings', updated);
    return structuredClone(updated);
  }

  async getRfidPunches(tenantId: string): Promise<HardwarePunchEvent[]> {
    const list = await this.hydrateDomain(
      this.rfidPunchesByTenant,
      tenantId,
      'rfid_punches',
      (): HardwarePunchEvent[] => [
        {
          id: 'p-1',
          machineId: 'GATE-NORTH-TURNSTILE-01',
          badgeUid: 'E2:80:68:5A',
          personId: 'stu-01',
          personName: 'Aarav Mehta',
          personType: 'student',
          roleOrClass: 'Class 10A',
          direction: 'IN',
          timestamp: '2026-11-24T07:48:12',
          punctualityStatus: 'ON_TIME',
          isDuplicatePassback: false,
        },
        {
          id: 'p-2',
          machineId: 'GATE-NORTH-TURNSTILE-02',
          badgeUid: 'D1:44:88:99',
          personId: 'emp-001',
          personName: 'Dr. Rajeshwar Sharma',
          personType: 'staff',
          roleOrClass: 'Senior PGT Physics',
          direction: 'IN',
          timestamp: '2026-11-24T07:35:40',
          punctualityStatus: 'ON_TIME',
          isDuplicatePassback: false,
        },
        {
          id: 'p-3',
          machineId: 'GATE-NORTH-TURNSTILE-01',
          badgeUid: 'A4:19:92:B1',
          personId: 'stu-02',
          personName: 'Diya Kapoor',
          personType: 'student',
          roleOrClass: 'Class 10B',
          direction: 'IN',
          timestamp: '2026-11-24T08:04:15',
          punctualityStatus: 'LATE',
          isDuplicatePassback: false,
        },
      ]
    );
    return list.map((p) => ({ ...p }));
  }

  async recordRfidGatePunch(
    tenantId: string,
    payload: {
      machineId: string;
      badgeUid: string;
      person: { id: string; name: string; type: 'student' | 'staff'; roleOrClass: string };
      direction: 'IN' | 'OUT';
      timestamp?: string;
    }
  ): Promise<{
    event: HardwarePunchEvent;
    accepted: boolean;
    rejectReason?: string;
    punches: HardwarePunchEvent[];
  }> {
    const current = await this.getRfidPunches(tenantId);
    const result = processGatePunch(
      payload.machineId,
      payload.badgeUid,
      payload.person,
      payload.direction,
      payload.timestamp || new Date().toISOString(),
      current
    );
    const next = [result.event, ...current];
    await this.commitDomain(this.rfidPunchesByTenant, tenantId, 'rfid_punches', next);
    return {
      ...result,
      punches: next.map((p) => ({ ...p })),
    };
  }

  // 10. Dashboard Analytics
  async getDashboardAnalytics(tenantId: string) {
    const totalStudents = this.enrollments.filter((e) => e.tenant_id === tenantId).length;
    const totalEmployees = this.employees.filter((emp) => emp.tenant_id === tenantId).length;
    const totalCampuses = this.campuses.filter((c) => c.tenant_id === tenantId).length;

    const todayStr = await this.getLatestAttendanceDate(tenantId);
    const todayAttendance = this.attendance.filter(
      (a) => a.tenant_id === tenantId && a.attendance_date === todayStr
    );
    const presentCount = todayAttendance.filter(
      (a) => a.status === 'present' || a.status === 'late'
    ).length;
    const attendanceRate = todayAttendance.length > 0 
      ? Math.round((presentCount / todayAttendance.length) * 100) 
      : 95;

    const allTx = this.feeTransactions.filter((tx) => tx.tenant_id === tenantId && tx.status === 'successful');
    const totalCollected = allTx.reduce((acc, curr) => acc + curr.total_amount, 0);

    const allAlloc = this.feeAllocations.filter((a) => a.tenant_id === tenantId);
    const totalDue = allAlloc.reduce((acc, curr) => acc + (curr.due_amount - curr.discount_amount - curr.paid_amount), 0);

    return {
      totalStudents,
      totalEmployees,
      totalCampuses,
      todayAttendanceRate: attendanceRate,
      feeCollectionTotal: totalCollected,
      feePendingTotal: totalDue,
      recentTransactions: allTx.slice(0, 5),
    };
  }

  // 11. Platform Tenant Registry & Self-Service Onboarding
  async listPlatformTenants(): Promise<TenantAccount[]> {
    const list = await this.hydrateDomain(
      this.provisionedTenantsByRegistry,
      'platform-global',
      'platform_tenants',
      (): TenantAccount[] => [
        {
          id: 'tenant-dpga-delhi',
          name: 'Delhi Public Global Academy',
          subdomain: 'dpga',
          affiliation: 'CBSE',
          planTier: 'GROWTH',
          status: 'ACTIVE',
          currentStudentCount: 2150,
          currentCampusCount: 2,
          storageUsedGB: 34,
          city: 'New Delhi',
          state: 'Delhi',
          primaryContact: '+91 11 2612 8900',
          renewalDate: '2027-04-01',
        },
        {
          id: 'tenant-sjs-mumbai',
          name: "St. Joseph's International Academy",
          subdomain: 'stjoseph',
          affiliation: 'ICSE',
          planTier: 'ENTERPRISE',
          status: 'ACTIVE',
          currentStudentCount: 4800,
          currentCampusCount: 4,
          storageUsedGB: 112,
          city: 'Mumbai',
          state: 'Maharashtra',
          primaryContact: '+91 22 4092 1800',
          renewalDate: '2027-04-01',
        },
        {
          id: 'tenant-kmms-lucknow',
          name: 'Kendriya Modern Model School',
          subdomain: 'kmms',
          affiliation: 'STATE_BOARD',
          planTier: 'STARTER',
          status: 'TRIAL',
          currentStudentCount: 650,
          currentCampusCount: 1,
          storageUsedGB: 9,
          city: 'Lucknow',
          state: 'Uttar Pradesh',
          primaryContact: '+91 522 281 4400',
          renewalDate: '2027-01-31',
        },
      ]
    );
    return list.map((t) => ({ ...t }));
  }

  async togglePlatformTenantStatus(tenantId: string): Promise<TenantAccount[]> {
    const current = await this.listPlatformTenants();
    const next = current.map((t) =>
      t.id === tenantId
        ? { ...t, status: (t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE') as TenantAccount['status'] }
        : t
    );
    await this.commitDomain(
      this.provisionedTenantsByRegistry,
      'platform-global',
      'platform_tenants',
      next
    );
    return next.map((t) => ({ ...t }));
  }

  async listDemoConsultations(): Promise<
    Array<{
      id: string;
      contactName: string;
      officialEmail: string;
      phone: string;
      institutionCity: string;
      requestedAt: string;
    }>
  > {
    const existing = await this.hydrateDomain(
      this.demoConsultationsByPlatform,
      'platform-global',
      'demo_consultations',
      () => []
    );
    return existing.map((item) => ({ ...item }));
  }

  async submitDemoConsultation(payload: {
    contactName: string;
    officialEmail: string;
    phone: string;
    institutionCity: string;
  }): Promise<{
    id: string;
    contactName: string;
    officialEmail: string;
    phone: string;
    institutionCity: string;
    requestedAt: string;
  }> {
    const existing = await this.hydrateDomain(
      this.demoConsultationsByPlatform,
      'platform-global',
      'demo_consultations',
      () => []
    );
    const created = {
      id: `demo-${Date.now()}`,
      contactName: payload.contactName.trim(),
      officialEmail: payload.officialEmail.trim().toLowerCase(),
      phone: payload.phone.trim(),
      institutionCity: payload.institutionCity.trim(),
      requestedAt: new Date().toISOString(),
    };
    const next = [created, ...existing];
    await this.commitDomain(
      this.demoConsultationsByPlatform,
      'platform-global',
      'demo_consultations',
      next
    );
    return structuredClone(created);
  }

  async provisionTenantWorkspace(payload: {
    schoolName: string;
    subdomain: string;
    affiliation: BoardAffiliation;
    campusName: string;
    campusCode: string;
    sessionName: string;
    planTier?: SaaSPlanTier;
    primaryEmail?: string;
    primaryPhone?: string;
    city?: string;
    state?: string;
    actingTenantId?: string;
  }): Promise<{
    tenant: TenantAccount;
    campus: Campus;
    session: AcademicSession;
    settings: PortalSchoolSettings;
  }> {
    const cleanSchoolName = payload.schoolName.trim();
    const normalizedSlug = payload.subdomain.trim().toLowerCase();
    const cleanCampusName = payload.campusName.trim();
    const cleanCampusCode = payload.campusCode.trim().toUpperCase();
    const cleanSessionName = payload.sessionName.trim();

    if (!cleanSchoolName) {
      throw new Error('Official school name is required.');
    }
    const slugCheck = validateSubdomainSlug(normalizedSlug);
    if (!slugCheck.valid) {
      throw new Error(slugCheck.error || 'Invalid tenant subdomain.');
    }
    if (!cleanCampusName || !cleanCampusCode) {
      throw new Error('Primary campus name and campus code are required.');
    }
    if (!cleanSessionName) {
      throw new Error('Academic session year is required.');
    }

    const existing = await this.listPlatformTenants();
    if (existing.some((t) => t.subdomain.toLowerCase() === normalizedSlug)) {
      throw new Error(`Subdomain "${normalizedSlug}.vidyaos.app" is already registered.`);
    }

    const now = new Date().toISOString();
    const tenantId = `tenant-${normalizedSlug}-${Date.now().toString().slice(-4)}`;
    const mappedAffiliation: TenantAccount['affiliation'] =
      payload.affiliation === 'ICSE'
        ? 'ICSE'
        : payload.affiliation === 'IB'
          ? 'IB'
          : payload.affiliation === 'State Board'
            ? 'STATE_BOARD'
            : 'CBSE';

    const account: TenantAccount = {
      id: tenantId,
      name: cleanSchoolName,
      subdomain: normalizedSlug,
      affiliation: mappedAffiliation,
      planTier: payload.planTier || 'GROWTH',
      status: 'ACTIVE',
      currentStudentCount: 0,
      currentCampusCount: 1,
      storageUsedGB: 1,
      city: payload.city?.trim() || 'New Delhi',
      state: payload.state?.trim() || 'Delhi',
      primaryContact: payload.primaryPhone?.trim() || '+91 11 4000 1000',
      renewalDate: '2027-04-01',
    };

    const tenantRecord: Tenant = {
      id: tenantId,
      name: cleanSchoolName,
      slug: normalizedSlug,
      affiliation: payload.affiliation,
      primary_email: payload.primaryEmail?.trim() || `admin@${normalizedSlug}.edu.in`,
      primary_phone: account.primaryContact,
      city: account.city,
      state: account.state,
      status: 'active',
      settings: {
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        academicYearStartMonth: 4,
      },
      created_at: now,
      updated_at: now,
    };

    const campus: Campus = {
      id: `campus-${normalizedSlug}-01`,
      tenant_id: tenantId,
      name: cleanCampusName,
      code: cleanCampusCode,
      address: `${cleanCampusName}, ${account.city}`,
      phone: account.primaryContact,
      email: tenantRecord.primary_email,
      is_main: true,
      created_at: now,
    };

    const sessionStartYear = Number.parseInt(cleanSessionName.slice(0, 4), 10) || 2026;
    const session: AcademicSession = {
      id: `session-${normalizedSlug}-${cleanSessionName.replace(/[^a-z0-9-]/gi, '')}`,
      tenant_id: tenantId,
      name: cleanSessionName,
      start_date: `${sessionStartYear}-04-01`,
      end_date: `${sessionStartYear + 1}-03-31`,
      is_current: true,
    };

    this.tenants.push(tenantRecord);
    this.campuses.push(campus);
    this.sessions.push(session);

    const updatedRegistry = [account, ...existing];
    await this.commitDomain(
      this.provisionedTenantsByRegistry,
      'platform-global',
      'platform_tenants',
      updatedRegistry
    );

    const targetSettingsTenant = payload.actingTenantId || tenantId;
    const settings = await this.saveSchoolSettings(targetSettingsTenant, {
      schoolName: cleanSchoolName,
      affiliation: payload.affiliation,
      schoolCode: cleanCampusCode,
      email: tenantRecord.primary_email,
      phone: tenantRecord.primary_phone,
    });

    if (targetSettingsTenant !== tenantId) {
      await this.saveSchoolSettings(tenantId, {
        schoolName: cleanSchoolName,
        affiliation: payload.affiliation,
        schoolCode: cleanCampusCode,
        email: tenantRecord.primary_email,
        phone: tenantRecord.primary_phone,
      });
    }

    return {
      tenant: { ...account },
      campus: { ...campus },
      session: { ...session },
      settings,
    };
  }

  // 12. CWSN Inclusive Education Plans (IEP) & School Holiday Gazette
  async getCwsnProfiles(tenantId: string): Promise<CwsnStudentProfile[]> {
    const list = await this.hydrateDomain(
      this.cwsnProfilesByTenant,
      tenantId,
      'cwsn_iep_profiles',
      (): CwsnStudentProfile[] => structuredClone(INITIAL_CWSN_PROFILES)
    );
    return structuredClone(list);
  }

  async updateCwsnIepGoal(
    tenantId: string,
    payload: {
      studentId: string;
      goalId: string;
      status: IepGoalStatus;
      progressPercentage: number;
      educatorNotes?: string;
    }
  ): Promise<CwsnStudentProfile | null> {
    const current = await this.getCwsnProfiles(tenantId);
    const idx = current.findIndex((p) => p.id === payload.studentId);
    if (idx < 0) return null;

    const updated = updateIepGoal(
      current[idx],
      payload.goalId,
      payload.status,
      Math.min(100, Math.max(0, Number(payload.progressPercentage) || 0)),
      payload.educatorNotes
    );
    const next = [...current];
    next[idx] = updated;
    await this.commitDomain(this.cwsnProfilesByTenant, tenantId, 'cwsn_iep_profiles', next);
    return structuredClone(updated);
  }

  async getSchoolHolidays(tenantId: string): Promise<SchoolHoliday[]> {
    const list = await this.hydrateDomain(
      this.schoolHolidaysByTenant,
      tenantId,
      'school_holidays',
      (): SchoolHoliday[] => structuredClone(INITIAL_SCHOOL_HOLIDAYS)
    );
    return list.map((h) => ({ ...h }));
  }

  async addSchoolHoliday(
    tenantId: string,
    payload: Omit<SchoolHoliday, 'id'>
  ): Promise<{ created: SchoolHoliday; holidays: SchoolHoliday[] }> {
    const current = await this.getSchoolHolidays(tenantId);
    const created: SchoolHoliday = {
      ...payload,
      id: `h-${Date.now()}`,
    };
    const next = [...current, created].sort((a, b) => a.startDate.localeCompare(b.startDate));
    await this.commitDomain(this.schoolHolidaysByTenant, tenantId, 'school_holidays', next);
    return { created: { ...created }, holidays: next.map((h) => ({ ...h })) };
  }

  // 13. CBSE Activities (EBSB & Sahodaya), Hubs of Learning & Alumni Mentorship
  async getEbsbState(tenantId: string): Promise<PortalEbsbState> {
    const state = await this.hydrateDomain(
      this.ebsbStateByTenant,
      tenantId,
      'ebsb_state',
      (): PortalEbsbState => ({
        activities: structuredClone(INITIAL_EBSB_ACTIVITIES),
        studentLogs: structuredClone(INITIAL_STUDENT_BHASHA_LOGS),
      })
    );
    return structuredClone(state);
  }

  async createEbsbActivity(
    tenantId: string,
    activity: Omit<EBSBActivity, 'id' | 'status' | 'evidencePhotoCount' | 'reportFiledToCBSE'>
  ): Promise<PortalEbsbState> {
    const state = await this.getEbsbState(tenantId);
    const created: EBSBActivity = {
      ...activity,
      id: `ebsb-${Date.now()}`,
      status: 'planned',
      evidencePhotoCount: 0,
      reportFiledToCBSE: false,
    };
    const next: PortalEbsbState = {
      ...state,
      activities: [created, ...state.activities],
    };
    await this.commitDomain(this.ebsbStateByTenant, tenantId, 'ebsb_state', next);
    return structuredClone(next);
  }

  async completeEbsbActivity(tenantId: string, activityId: string): Promise<PortalEbsbState> {
    const state = await this.getEbsbState(tenantId);
    const next: PortalEbsbState = {
      ...state,
      activities: state.activities.map((a) =>
        a.id === activityId
          ? { ...a, status: 'completed', evidencePhotoCount: 15, reportFiledToCBSE: true }
          : a
      ),
    };
    await this.commitDomain(this.ebsbStateByTenant, tenantId, 'ebsb_state', next);
    return structuredClone(next);
  }

  async logEbsbBhashaPractice(
    tenantId: string,
    studentLogId: string,
    delta = 5
  ): Promise<PortalEbsbState> {
    const state = await this.getEbsbState(tenantId);
    const today = new Date().toISOString().slice(0, 10);
    const next: PortalEbsbState = {
      ...state,
      studentLogs: state.studentLogs.map((log) => {
        if (log.id !== studentLogId) return log;
        const nextCount = Math.min(100, log.sentencesMastered + Math.max(1, delta));
        return {
          ...log,
          sentencesMastered: nextCount,
          badgeEarned: calculateBhashaBadge(nextCount),
          lastPracticedDate: today,
        };
      }),
    };
    await this.commitDomain(this.ebsbStateByTenant, tenantId, 'ebsb_state', next);
    return structuredClone(next);
  }

  async getSahodayaEvents(tenantId: string): Promise<SahodayaEvent[]> {
    const list = await this.hydrateDomain(
      this.sahodayaEventsByTenant,
      tenantId,
      'sahodaya_events',
      (): SahodayaEvent[] => structuredClone(INITIAL_SAHODAYA_EVENTS)
    );
    return structuredClone(list);
  }

  async createSahodayaEvent(
    tenantId: string,
    payload: Omit<SahodayaEvent, 'id' | 'code' | 'status' | 'delegates' | 'escorts'>
  ): Promise<{ created: SahodayaEvent; events: SahodayaEvent[] }> {
    const current = await this.getSahodayaEvents(tenantId);
    const seq = 101 + current.length;
    const created: SahodayaEvent = {
      ...payload,
      id: `sah-${Date.now()}`,
      code: `SAH-2026-${seq}`,
      status: 'registration',
      delegates: [
        {
          id: `del-${Date.now()}-1`,
          studentId: 'STU-1088',
          studentName: 'Anvit Sharma',
          grade: 'Class 10',
          section: 'A',
          role: 'Lead Representative',
          parentConsentNOC: 'pending',
          medicalClearance: true,
          emergencyPhone: '+91 98111 00223',
          bloodGroup: 'B+',
        },
      ],
      escorts: [
        {
          id: `esc-${Date.now()}-1`,
          staffId: 'EMP-T14',
          name: 'Mr. Rajesh Khurana',
          designation: 'Activity In-Charge',
          phone: '+91 98102 33445',
          isLeadEscort: true,
        },
      ],
    };
    const next = [created, ...current];
    await this.commitDomain(this.sahodayaEventsByTenant, tenantId, 'sahodaya_events', next);
    return { created: structuredClone(created), events: structuredClone(next) };
  }

  async updateSahodayaEventMutation(
    tenantId: string,
    payload:
      | { kind: 'TOGGLE_CONSENT'; eventId: string; delegateId: string }
      | { kind: 'TOGGLE_MEDICAL'; eventId: string; delegateId: string }
      | { kind: 'DISPATCH'; eventId: string }
      | {
          kind: 'RESULT';
          eventId: string;
          position: NonNullable<SahodayaEvent['result']>['position'];
          trophyWon: string;
          remarks: string;
        }
  ): Promise<SahodayaEvent[]> {
    const current = await this.getSahodayaEvents(tenantId);
    const next = current.map((ev) => {
      if (ev.id !== payload.eventId) return ev;
      if (payload.kind === 'TOGGLE_CONSENT') {
        return {
          ...ev,
          delegates: ev.delegates.map((d) => {
            if (d.id !== payload.delegateId) return d;
            const nextStatus: NOCStatus =
              d.parentConsentNOC === 'verified' ? 'pending' : 'verified';
            return { ...d, parentConsentNOC: nextStatus };
          }),
        };
      }
      if (payload.kind === 'TOGGLE_MEDICAL') {
        return {
          ...ev,
          delegates: ev.delegates.map((d) =>
            d.id === payload.delegateId ? { ...d, medicalClearance: !d.medicalClearance } : d
          ),
        };
      }
      if (payload.kind === 'DISPATCH') {
        return { ...ev, status: 'dispatched' as const };
      }
      const pts = (payload.position ? POSITION_POINTS[payload.position] : undefined) || 1;
      return {
        ...ev,
        status: 'completed' as const,
        result: {
          position: payload.position,
          trophyWon: payload.trophyWon,
          points: pts,
          certificateIssued: true,
          remarks: payload.remarks,
        },
      };
    });
    await this.commitDomain(this.sahodayaEventsByTenant, tenantId, 'sahodaya_events', next);
    return structuredClone(next);
  }

  async getHubsOfLearningState(tenantId: string): Promise<PortalHubsState> {
    const state = await this.hydrateDomain(
      this.hubsStateByTenant,
      tenantId,
      'hubs_of_learning_state',
      (): PortalHubsState => ({
        bookings: structuredClone(INITIAL_RESOURCE_BOOKINGS),
        moderations: structuredClone(INITIAL_PREBOARD_MODERATIONS),
        observations: structuredClone(INITIAL_PEER_OBSERVATIONS),
      })
    );
    return structuredClone(state);
  }

  async saveHubsOfLearningState(
    tenantId: string,
    next: PortalHubsState
  ): Promise<PortalHubsState> {
    await this.commitDomain(this.hubsStateByTenant, tenantId, 'hubs_of_learning_state', next);
    return structuredClone(next);
  }

  async getAlumniMentorshipSessions(tenantId: string): Promise<MentorshipSessionRequest[]> {
    const list = await this.hydrateDomain(
      this.alumniSessionsByTenant,
      tenantId,
      'alumni_mentorship_sessions',
      (): MentorshipSessionRequest[] => structuredClone(INITIAL_MENTORSHIP_SESSIONS)
    );
    return structuredClone(list);
  }

  async getAlumniWorkspace(tenantId: string): Promise<PortalAlumniWorkspace> {
    const state = await this.hydrateDomain(
      this.alumniWorkspaceByTenant,
      tenantId,
      'alumni_workspace_state',
      (): PortalAlumniWorkspace => ({
        alumni: structuredClone(INITIAL_ALUMNI_ROSTER),
        transcriptRequests: structuredClone(INITIAL_TRANSCRIPT_REQUESTS),
      })
    );
    return structuredClone(state);
  }

  async registerAlumniProfile(
    tenantId: string,
    payload: Omit<AlumniProfile, 'id'>
  ): Promise<{ created: AlumniProfile; workspace: PortalAlumniWorkspace }> {
    const current = await this.getAlumniWorkspace(tenantId);
    const created: AlumniProfile = {
      ...payload,
      id: `alm-${Date.now()}`,
    };
    const next: PortalAlumniWorkspace = {
      ...current,
      alumni: [created, ...current.alumni],
    };
    await this.commitDomain(this.alumniWorkspaceByTenant, tenantId, 'alumni_workspace_state', next);
    return { created: structuredClone(created), workspace: structuredClone(next) };
  }

  async updateTranscriptStatus(
    tenantId: string,
    requestId: string,
    status: TranscriptRequest['status']
  ): Promise<PortalAlumniWorkspace> {
    const current = await this.getAlumniWorkspace(tenantId);
    const next: PortalAlumniWorkspace = {
      ...current,
      transcriptRequests: current.transcriptRequests.map((r) =>
        r.id === requestId ? { ...r, status } : r
      ),
    };
    await this.commitDomain(this.alumniWorkspaceByTenant, tenantId, 'alumni_workspace_state', next);
    return structuredClone(next);
  }

  async concludeAlumniMentorshipSession(
    tenantId: string,
    sessionId: string
  ): Promise<MentorshipSessionRequest[]> {
    const current = await this.getAlumniMentorshipSessions(tenantId);
    const next = updateMentorshipStatus(
      current,
      sessionId,
      'COMPLETED',
      'Session verified by academic counselor.'
    );
    await this.commitDomain(
      this.alumniSessionsByTenant,
      tenantId,
      'alumni_mentorship_sessions',
      next
    );
    return structuredClone(next);
  }

  async bookAlumniMentorshipSession(
    tenantId: string,
    payload: {
      mentorId: string;
      studentAdmissionNo: string;
      studentName: string;
      studentGrade: string;
      statementOfPurpose: string;
      preferredSlot: string;
    }
  ): Promise<{ created: MentorshipSessionRequest; sessions: MentorshipSessionRequest[] }> {
    const workspace = await this.getAlumniWorkspace(tenantId);
    const mentor = workspace.alumni.find((m) => m.id === payload.mentorId);
    if (!mentor) {
      throw new Error('Selected alumni mentor profile not found.');
    }
    const created = createMentorshipRequest(mentor, {
      studentAdmissionNo: payload.studentAdmissionNo,
      studentName: payload.studentName,
      studentGrade: payload.studentGrade,
      statementOfPurpose: payload.statementOfPurpose,
      preferredSlot: payload.preferredSlot,
    });
    const current = await this.getAlumniMentorshipSessions(tenantId);
    const next = [created, ...current];
    await this.commitDomain(
      this.alumniSessionsByTenant,
      tenantId,
      'alumni_mentorship_sessions',
      next
    );
    return { created: structuredClone(created), sessions: structuredClone(next) };
  }

  // Inclusive Multi-Disciplinary Resource Room
  async getResourceRoomState(tenantId: string): Promise<PortalResourceRoomState> {
    const state = await this.hydrateDomain(
      this.resourceRoomByTenant,
      tenantId,
      'inclusive_resource_room_state',
      (): PortalResourceRoomState => ({
        equipment: structuredClone(INITIAL_EQUIPMENT),
        sessions: structuredClone(INITIAL_THERAPY_SESSIONS),
      })
    );
    return structuredClone(state);
  }

  async toggleResourceEquipment(
    tenantId: string,
    equipmentId: string,
    studentId?: string,
    studentName?: string
  ): Promise<PortalResourceRoomState> {
    const current = await this.getResourceRoomState(tenantId);
    const next: PortalResourceRoomState = {
      ...current,
      equipment: toggleEquipmentAssignment(
        current.equipment,
        equipmentId,
        studentId,
        studentName
      ),
    };
    await this.commitDomain(
      this.resourceRoomByTenant,
      tenantId,
      'inclusive_resource_room_state',
      next
    );
    return structuredClone(next);
  }

  async createResourceEquipment(
    tenantId: string,
    payload: Omit<SensoryEquipment, 'id' | 'serialNumber' | 'status' | 'lastSanitizedAt'>
  ): Promise<PortalResourceRoomState> {
    const current = await this.getResourceRoomState(tenantId);
    const created: SensoryEquipment = {
      ...payload,
      id: `EQ-${Date.now()}`,
      serialNumber: `SN-${101 + current.equipment.length}`,
      status: 'AVAILABLE',
      lastSanitizedAt: new Date().toISOString().split('T')[0],
    };
    const next: PortalResourceRoomState = {
      ...current,
      equipment: [...current.equipment, created],
    };
    await this.commitDomain(
      this.resourceRoomByTenant,
      tenantId,
      'inclusive_resource_room_state',
      next
    );
    return structuredClone(next);
  }

  async createTherapySession(
    tenantId: string,
    payload: Omit<TherapySessionLog, 'id' | 'sessionDate' | 'status'>
  ): Promise<PortalResourceRoomState> {
    const current = await this.getResourceRoomState(tenantId);
    const created: TherapySessionLog = {
      ...payload,
      id: `TH-${Date.now()}`,
      sessionDate: new Date().toISOString().split('T')[0],
      status: 'Completed',
    };
    const next: PortalResourceRoomState = {
      ...current,
      sessions: [created, ...current.sessions],
    };
    await this.commitDomain(
      this.resourceRoomByTenant,
      tenantId,
      'inclusive_resource_room_state',
      next
    );
    return structuredClone(next);
  }

  // 14. Institutional Academic Calendar & Live Bus Telemetry
  async getAcademicCalendarEvents(tenantId: string): Promise<CalendarEvent[]> {
    const list = await this.hydrateDomain(
      this.calendarEventsByTenant,
      tenantId,
      'academic_calendar_events',
      (): CalendarEvent[] => structuredClone(INITIAL_ACADEMIC_EVENTS)
    );
    return structuredClone(list);
  }

  async addAcademicCalendarEvent(
    tenantId: string,
    payload: Omit<CalendarEvent, 'id'>
  ): Promise<{ created: CalendarEvent; events: CalendarEvent[] }> {
    const current = await this.getAcademicCalendarEvents(tenantId);
    const created: CalendarEvent = {
      ...payload,
      id: `evt-${Date.now().toString().slice(-6)}`,
    };
    const next = [created, ...current];
    await this.commitDomain(
      this.calendarEventsByTenant,
      tenantId,
      'academic_calendar_events',
      next
    );
    return { created: structuredClone(created), events: structuredClone(next) };
  }

  async getBusTelemetry(tenantId: string): Promise<PortalBusTelemetryState> {
    const state = await this.hydrateDomain(
      this.busTelemetryByTenant,
      tenantId,
      'gps_telemetry_state',
      (): PortalBusTelemetryState => ({
        routeName: 'Route 12: South Delhi Morning Shuttle',
        vehicleNumber: 'DL 1P C 8492',
        driverName: 'Ram Singh',
        driverPhone: '+91 98711 23456',
        currentStopIndex: 3,
        speed: 36,
        fuel: 74,
        stops: structuredClone(INITIAL_BUS_STOPS),
        lastDispatchAt: null,
      })
    );
    return structuredClone(state);
  }

  async setBusTelemetryStop(
    tenantId: string,
    targetIndex: number
  ): Promise<PortalBusTelemetryState> {
    const current = await this.getBusTelemetry(tenantId);
    const clampedIdx = Math.max(0, Math.min(current.stops.length - 1, targetIndex));
    const isReset = clampedIdx === 3 && targetIndex === 3 && current.currentStopIndex >= 3;
    const stops: RouteStop[] = current.stops.map((s, idx) => ({
      ...s,
      status: idx < clampedIdx ? 'passed' : idx === clampedIdx ? 'current' : 'upcoming',
    }));
    const next: PortalBusTelemetryState = {
      ...current,
      currentStopIndex: clampedIdx,
      speed: isReset ? 36 : 28 + ((clampedIdx * 7) % 14),
      fuel: isReset ? 74 : Math.max(10, current.fuel - 2),
      stops,
    };
    await this.commitDomain(this.busTelemetryByTenant, tenantId, 'gps_telemetry_state', next);
    return structuredClone(next);
  }

  async markBusEtaDispatched(
    tenantId: string,
    dispatchedAt: string
  ): Promise<PortalBusTelemetryState> {
    const current = await this.getBusTelemetry(tenantId);
    const next: PortalBusTelemetryState = {
      ...current,
      lastDispatchAt: dispatchedAt,
    };
    await this.commitDomain(this.busTelemetryByTenant, tenantId, 'gps_telemetry_state', next);
    return structuredClone(next);
  }

  // 15. Teacher Weekly Diary & Inter-House Championship Standings
  async getTeacherDiaryEntries(tenantId: string): Promise<TeacherDiaryEntry[]> {
    const list = await this.hydrateDomain(
      this.teacherDiaryByTenant,
      tenantId,
      'teacher_diary_entries',
      (): TeacherDiaryEntry[] => structuredClone(INITIAL_DIARY_ENTRIES)
    );
    return structuredClone(list);
  }

  async addTeacherDiaryEntry(
    tenantId: string,
    payload: Omit<TeacherDiaryEntry, 'id' | 'supervisorStatus'>
  ): Promise<{ created: TeacherDiaryEntry; entries: TeacherDiaryEntry[] }> {
    const current = await this.getTeacherDiaryEntries(tenantId);
    const created: TeacherDiaryEntry = {
      ...payload,
      id: `dry-${Date.now()}`,
      supervisorStatus: 'SUBMITTED',
    };
    const next = [...current, created];
    await this.commitDomain(this.teacherDiaryByTenant, tenantId, 'teacher_diary_entries', next);
    return { created: structuredClone(created), entries: structuredClone(next) };
  }

  async verifyTeacherDiaryWeek(
    tenantId: string,
    weekNumber: number,
    supervisorRemarks: string
  ): Promise<TeacherDiaryEntry[]> {
    const current = await this.getTeacherDiaryEntries(tenantId);
    const weekEntries = current.filter((e) => e.weekNumber === weekNumber);
    const verified = verifyWeeklyDiaryBatch(weekEntries, supervisorRemarks);
    const next = current.map((e) => verified.find((v) => v.id === e.id) || e);
    await this.commitDomain(this.teacherDiaryByTenant, tenantId, 'teacher_diary_entries', next);
    return structuredClone(next);
  }

  async getHouseChampionshipState(tenantId: string): Promise<PortalHouseChampionshipState> {
    const state = await this.hydrateDomain(
      this.houseChampionshipByTenant,
      tenantId,
      'house_championship_state',
      (): PortalHouseChampionshipState => ({
        events: structuredClone(INITIAL_HOUSE_EVENTS),
        tallies: structuredClone(INITIAL_MEDAL_TALLIES),
      })
    );
    return structuredClone(state);
  }

  async concludeHouseEvent(
    tenantId: string,
    payload: {
      eventId: string;
      firstHouse: HouseName;
      secondHouse: HouseName;
      thirdHouse: HouseName;
      honorees: string[];
    }
  ): Promise<{
    state: PortalHouseChampionshipState;
    pointsAwarded: Record<HouseName, number>;
    concludedTitle: string;
  }> {
    const current = await this.getHouseChampionshipState(tenantId);
    const target = current.events.find((e) => e.id === payload.eventId);
    if (!target) {
      throw new Error('Selected Inter-House event not found.');
    }
    const { concludedEvent, pointsAwarded } = recordEventResult(
      target,
      payload.firstHouse,
      payload.secondHouse,
      payload.thirdHouse,
      payload.honorees
    );
    const next: PortalHouseChampionshipState = {
      events: current.events.map((ev) => (ev.id === concludedEvent.id ? concludedEvent : ev)),
      tallies: {
        ...current.tallies,
        [payload.firstHouse]: {
          ...current.tallies[payload.firstHouse],
          gold: current.tallies[payload.firstHouse].gold + 1,
        },
        [payload.secondHouse]: {
          ...current.tallies[payload.secondHouse],
          silver: current.tallies[payload.secondHouse].silver + 1,
        },
        [payload.thirdHouse]: {
          ...current.tallies[payload.thirdHouse],
          bronze: current.tallies[payload.thirdHouse].bronze + 1,
        },
      },
    };
    await this.commitDomain(
      this.houseChampionshipByTenant,
      tenantId,
      'house_championship_state',
      next
    );
    return {
      state: structuredClone(next),
      pointsAwarded,
      concludedTitle: concludedEvent.title,
    };
  }

  // 16. Faculty Leave & Automated Period Substitution Matrix
  async getSubstitutionState(tenantId: string): Promise<PortalSubstitutionState> {
    const state = await this.hydrateDomain(
      this.substitutionStateByTenant,
      tenantId,
      'faculty_substitution_state',
      (): PortalSubstitutionState => ({
        leaves: [
          {
            id: 'lv-01',
            teacherId: 'tch-01',
            teacherName: 'Smt. Ananya Sen',
            leaveType: 'CASUAL_LEAVE',
            startDate: '2024-11-20',
            endDate: '2024-11-21',
            reason: 'Family wedding celebration in Jaipur',
            status: 'APPROVED',
            appliedAt: '2024-11-15',
          },
          {
            id: 'lv-02',
            teacherId: 'tch-01',
            teacherName: 'Smt. Ananya Sen',
            leaveType: 'MEDICAL_LEAVE',
            startDate: '2024-10-01',
            endDate: '2024-10-03',
            reason: 'Viral fever & acute respiratory congestion',
            status: 'APPROVED',
            appliedAt: '2024-09-30',
          },
          {
            id: 'lv-03',
            teacherId: 'tch-03',
            teacherName: 'Dr. V. K. Saxena',
            leaveType: 'ON_DUTY_CBSE',
            startDate: '2024-11-28',
            endDate: '2024-11-29',
            reason: 'Appointed as CBSE Center Superintendent for Regional Olympiad',
            status: 'PENDING',
            appliedAt: '2024-11-24',
          },
        ],
        substitutions: [
          {
            id: 'sub-01',
            date: '2024-11-25',
            periodNo: 1,
            absentTeacherId: 'tch-01',
            absentTeacherName: 'Smt. Ananya Sen',
            substituteTeacherId: 'tch-06',
            substituteTeacherName: 'Smt. Kavita Sharma',
            classGrade: 10,
            section: 'A',
            subject: 'Mathematics',
            notes: 'Subject Specialist Arrangement (Mathematics)',
            status: 'ACKNOWLEDGED',
          },
          {
            id: 'sub-02',
            date: '2024-11-25',
            periodNo: 3,
            absentTeacherId: 'tch-01',
            absentTeacherName: 'Smt. Ananya Sen',
            substituteTeacherId: 'tch-02',
            substituteTeacherName: 'Dr. R. Ramanujan',
            classGrade: 12,
            section: 'A',
            subject: 'Mathematics',
            notes: 'Senior Secondary Study Hall Supervision',
            status: 'ASSIGNED',
          },
        ],
      })
    );
    return structuredClone(state);
  }

  async applyFacultyLeave(
    tenantId: string,
    payload: Omit<FacultyLeaveApplication, 'id' | 'status' | 'appliedAt'>
  ): Promise<PortalSubstitutionState> {
    const current = await this.getSubstitutionState(tenantId);
    const created: FacultyLeaveApplication = {
      ...payload,
      id: `lv-${Date.now()}`,
      status: 'PENDING',
      appliedAt: new Date().toISOString().split('T')[0],
    };
    const next: PortalSubstitutionState = {
      ...current,
      leaves: [created, ...current.leaves],
    };
    await this.commitDomain(
      this.substitutionStateByTenant,
      tenantId,
      'faculty_substitution_state',
      next
    );
    return structuredClone(next);
  }

  async decideFacultyLeave(
    tenantId: string,
    leaveId: string,
    decision: 'APPROVED' | 'REJECTED'
  ): Promise<PortalSubstitutionState> {
    const current = await this.getSubstitutionState(tenantId);
    const next: PortalSubstitutionState = {
      ...current,
      leaves: current.leaves.map((l) => (l.id === leaveId ? { ...l, status: decision } : l)),
    };
    await this.commitDomain(
      this.substitutionStateByTenant,
      tenantId,
      'faculty_substitution_state',
      next
    );
    return structuredClone(next);
  }

  async runAutomatedSubstitution(
    tenantId: string,
    absentTeacherId: string
  ): Promise<{ state: PortalSubstitutionState; count: number; absentTeacherName: string }> {
    const current = await this.getSubstitutionState(tenantId);
    const absentTeacher = FACULTY_ROSTER.find((t) => t.id === absentTeacherId);
    if (!absentTeacher) {
      throw new Error('Selected faculty member not found in substitution roster.');
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    const newOrders = generateAutomatedSubstitutions(
      [{ id: absentTeacher.id, name: absentTeacher.name }],
      todayStr,
      'MONDAY',
      MOCK_SUBSTITUTION_SLOTS,
      FACULTY_ROSTER
    );
    const next: PortalSubstitutionState = {
      ...current,
      substitutions: newOrders,
    };
    await this.commitDomain(
      this.substitutionStateByTenant,
      tenantId,
      'faculty_substitution_state',
      next
    );
    return {
      state: structuredClone(next),
      count: newOrders.length,
      absentTeacherName: absentTeacher.name,
    };
  }

  // 17. Disaster Management & Fire Safety Audits
  async getDisasterManagementState(tenantId: string): Promise<PortalDisasterState> {
    const state = await this.hydrateDomain(
      this.disasterStateByTenant,
      tenantId,
      'disaster_management_state',
      (): PortalDisasterState => ({
        certificates: structuredClone(INITIAL_CERTIFICATES),
        equipment: structuredClone(INITIAL_FIRE_EQUIPMENT),
        drills: structuredClone(INITIAL_MOCK_DRILLS),
      })
    );
    return structuredClone(state);
  }

  async addMockDrillRecord(
    tenantId: string,
    drill: Omit<EvacuationMockDrill, 'id' | 'status'>
  ): Promise<PortalDisasterState> {
    const current = await this.getDisasterManagementState(tenantId);
    const created: EvacuationMockDrill = {
      ...drill,
      id: `DRILL-${Date.now()}`,
      status: 'COMPLETED',
    };
    const next: PortalDisasterState = {
      ...current,
      drills: [created, ...current.drills],
    };
    await this.commitDomain(this.disasterStateByTenant, tenantId, 'disaster_management_state', next);
    return structuredClone(next);
  }

  async addSafetyCertificateRecord(
    tenantId: string,
    cert: Omit<StatutorySafetyCertificate, 'id' | 'status' | 'pdfDocumentUrl'>
  ): Promise<PortalDisasterState> {
    const current = await this.getDisasterManagementState(tenantId);
    const created: StatutorySafetyCertificate = {
      ...cert,
      id: `CERT-${Date.now()}`,
      status: evaluateCertificateStatus(cert.expiryDate),
      pdfDocumentUrl: '/documents/statutory-safety-doc.pdf',
    };
    const next: PortalDisasterState = {
      ...current,
      certificates: [...current.certificates, created],
    };
    await this.commitDomain(this.disasterStateByTenant, tenantId, 'disaster_management_state', next);
    return structuredClone(next);
  }

  async addFireEquipmentRecord(
    tenantId: string,
    eq: Omit<
      FireSafetyEquipment,
      'id' | 'serialNumber' | 'lastInspectedDate' | 'nextHydroTestDueDate' | 'condition' | 'pressureGaugeNormal'
    >
  ): Promise<PortalDisasterState> {
    const current = await this.getDisasterManagementState(tenantId);
    const created: FireSafetyEquipment = {
      ...eq,
      id: `EQ-FIRE-${Date.now()}`,
      serialNumber: `FE-${101 + current.equipment.length}`,
      lastInspectedDate: new Date().toISOString().split('T')[0],
      nextHydroTestDueDate: '2027-11-30',
      condition: 'FUNCTIONAL',
      pressureGaugeNormal: true,
    };
    const next: PortalDisasterState = {
      ...current,
      equipment: [...current.equipment, created],
    };
    await this.commitDomain(this.disasterStateByTenant, tenantId, 'disaster_management_state', next);
    return structuredClone(next);
  }

  async toggleFireEquipmentCondition(
    tenantId: string,
    equipmentId: string
  ): Promise<PortalDisasterState> {
    const current = await this.getDisasterManagementState(tenantId);
    const next: PortalDisasterState = {
      ...current,
      equipment: current.equipment.map((eq) => {
        if (eq.id !== equipmentId) return eq;
        const nextCondition =
          eq.condition === 'FUNCTIONAL' ? ('REFILL_REQUIRED' as const) : ('FUNCTIONAL' as const);
        return {
          ...eq,
          condition: nextCondition,
          pressureGaugeNormal: nextCondition === 'FUNCTIONAL',
        };
      }),
    };
    await this.commitDomain(this.disasterStateByTenant, tenantId, 'disaster_management_state', next);
    return structuredClone(next);
  }

  // 18. Fleet Maintenance, Fuel Mileage & RTO Compliance
  async getFleetMaintenanceState(tenantId: string): Promise<PortalFleetMaintenanceState> {
    const state = await this.hydrateDomain(
      this.fleetMaintenanceByTenant,
      tenantId,
      'fleet_maintenance_state',
      (): PortalFleetMaintenanceState => ({
        vehicles: structuredClone(INITIAL_FLEET_RECORDS),
        fuelLogs: structuredClone(INITIAL_FUEL_LOGS),
        jobCards: structuredClone(INITIAL_SERVICE_CARDS),
      })
    );
    return structuredClone(state);
  }

  async addFleetFuelLog(
    tenantId: string,
    payload: {
      busId: string;
      date: string;
      litersFilled: number;
      costPerLiter: number;
      currentOdometerKm: number;
    }
  ): Promise<{ created: FuelLogEntry; state: PortalFleetMaintenanceState }> {
    const current = await this.getFleetMaintenanceState(tenantId);
    const targetBus = current.vehicles.find((v) => v.busId === payload.busId);
    if (!targetBus) {
      throw new Error('Selected fleet vehicle not found.');
    }
    const prevOdo = targetBus.currentOdometerKm;
    const distanceKm = Math.max(0, payload.currentOdometerKm - prevOdo);
    const mileage =
      payload.litersFilled > 0 ? Number((distanceKm / payload.litersFilled).toFixed(2)) : 0;
    const created: FuelLogEntry = {
      id: `fl-${Date.now()}`,
      busId: targetBus.busId,
      busNumber: targetBus.busNumber,
      date: payload.date,
      litersFilled: payload.litersFilled,
      costPerLiter: payload.costPerLiter,
      totalCost: payload.litersFilled * payload.costPerLiter,
      previousOdometerKm: prevOdo,
      currentOdometerKm: payload.currentOdometerKm,
      calculatedMileageKmPerL: mileage,
    };
    const next: PortalFleetMaintenanceState = {
      ...current,
      fuelLogs: [created, ...current.fuelLogs],
      vehicles: current.vehicles.map((v) =>
        v.busId === payload.busId ? { ...v, currentOdometerKm: payload.currentOdometerKm } : v
      ),
    };
    await this.commitDomain(this.fleetMaintenanceByTenant, tenantId, 'fleet_maintenance_state', next);
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async completeFleetJobCard(
    tenantId: string,
    jobId: string
  ): Promise<PortalFleetMaintenanceState> {
    const current = await this.getFleetMaintenanceState(tenantId);
    const next: PortalFleetMaintenanceState = {
      ...current,
      jobCards: current.jobCards.map((j) =>
        j.id === jobId ? { ...j, status: 'COMPLETED' as const } : j
      ),
    };
    await this.commitDomain(this.fleetMaintenanceByTenant, tenantId, 'fleet_maintenance_state', next);
    return structuredClone(next);
  }

  // 19. NEP 2020 10 Bagless Days & Atal Tinkering Lab (ATL) Innovation
  async getBaglessDaysState(tenantId: string): Promise<PortalBaglessDaysState> {
    const state = await this.hydrateDomain(
      this.baglessDaysByTenant,
      tenantId,
      'bagless_days_state',
      (): PortalBaglessDaysState => ({
        sessions: structuredClone(INITIAL_BAGLESS_SESSIONS),
        skillLogs: structuredClone(INITIAL_STUDENT_SKILL_LOGS),
      })
    );
    return structuredClone(state);
  }

  async createBaglessSession(
    tenantId: string,
    payload: Omit<
      BaglessDaySession,
      'id' | 'enrolledCount' | 'attendedCount' | 'status' | 'reflectionSubmissionCount'
    >
  ): Promise<{ created: BaglessDaySession; state: PortalBaglessDaysState }> {
    const current = await this.getBaglessDaysState(tenantId);
    const created: BaglessDaySession = {
      ...payload,
      id: `bag-${Date.now()}`,
      enrolledCount: 38,
      attendedCount: 0,
      status: 'scheduled',
      reflectionSubmissionCount: 0,
    };
    const next: PortalBaglessDaysState = {
      ...current,
      sessions: [created, ...current.sessions],
    };
    await this.commitDomain(this.baglessDaysByTenant, tenantId, 'bagless_days_state', next);
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async completeBaglessSession(
    tenantId: string,
    sessionId: string
  ): Promise<PortalBaglessDaysState> {
    const current = await this.getBaglessDaysState(tenantId);
    const next: PortalBaglessDaysState = {
      ...current,
      sessions: current.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              status: 'completed' as const,
              attendedCount: s.enrolledCount,
              reflectionSubmissionCount: s.enrolledCount,
            }
          : s
      ),
    };
    await this.commitDomain(this.baglessDaysByTenant, tenantId, 'bagless_days_state', next);
    return structuredClone(next);
  }

  async issueBaglessRubric(
    tenantId: string,
    payload: {
      studentId: string;
      studentName: string;
      grade: string;
      section: string;
      sessionId: string;
      sessionNumber: number;
      sessionTitle: string;
      craftCreated: string;
      rubric: {
        manualDexterity: number;
        toolSafety: number;
        creativityAndDesign: number;
        collaboration: number;
      };
    }
  ): Promise<{ created: StudentSkillLog; state: PortalBaglessDaysState }> {
    const current = await this.getBaglessDaysState(tenantId);
    const evalRes = calculateStudentVocationalRubric(payload.rubric);
    const code = generateVocationalCertificateCode(payload.studentId, payload.sessionNumber);
    const created: StudentSkillLog = {
      id: `sk-${Date.now()}`,
      studentId: payload.studentId,
      studentName: payload.studentName,
      grade: payload.grade,
      section: payload.section,
      sessionId: payload.sessionId,
      sessionTitle: payload.sessionTitle,
      craftCreated: payload.craftCreated,
      safetyGearAdhered: true,
      selfReflectionRating: 5,
      studentReflectionText:
        'Demonstrated strong hands-on engagement and workshop tool discipline.',
      skillObservationRubric: payload.rubric,
      totalRubricScore: evalRes.totalRubricScore,
      performanceGrade: evalRes.performanceGrade,
      certificateGenerated: true,
      certificateCode: code,
    };
    const next: PortalBaglessDaysState = {
      ...current,
      skillLogs: [created, ...current.skillLogs],
    };
    await this.commitDomain(this.baglessDaysByTenant, tenantId, 'bagless_days_state', next);
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async getAtlState(tenantId: string): Promise<PortalAtlState> {
    const state = await this.hydrateDomain(
      this.atlStateByTenant,
      tenantId,
      'atl_robotics_state',
      (): PortalAtlState => ({
        inventory: structuredClone(INITIAL_ATL_INVENTORY),
        projects: structuredClone(INITIAL_ATL_PROJECTS),
        mocSessions: structuredClone(INITIAL_MOC_SESSIONS),
      })
    );
    return structuredClone(state);
  }

  async createAtlProject(
    tenantId: string,
    payload: Omit<
      AtlProject,
      'id' | 'stage' | 'patentOrIpPotential' | 'lastUpdatedDate' | 'mentorFeedback'
    >
  ): Promise<{ created: AtlProject; state: PortalAtlState }> {
    const current = await this.getAtlState(tenantId);
    const created: AtlProject = {
      ...payload,
      id: `PROJ-ATL-${Date.now()}`,
      stage: 'IDEATION_AND_DESIGN',
      patentOrIpPotential: false,
      lastUpdatedDate: new Date().toISOString().split('T')[0],
      mentorFeedback: 'Project initiated and registered in ATL Innovation Register.',
    };
    const next: PortalAtlState = {
      ...current,
      projects: [created, ...current.projects],
    };
    await this.commitDomain(this.atlStateByTenant, tenantId, 'atl_robotics_state', next);
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async advanceAtlProjectStage(
    tenantId: string,
    projectId: string,
    nextStage: PrototypeStage
  ): Promise<PortalAtlState> {
    const current = await this.getAtlState(tenantId);
    const next: PortalAtlState = {
      ...current,
      projects: updateProjectStage(
        current.projects,
        projectId,
        nextStage,
        `Advanced to ${nextStage.replace(/_/g, ' ')} following faculty review.`
      ),
    };
    await this.commitDomain(this.atlStateByTenant, tenantId, 'atl_robotics_state', next);
    return structuredClone(next);
  }

  async createAtlEquipment(
    tenantId: string,
    payload: Omit<AtlEquipmentItem, 'id' | 'status'>
  ): Promise<PortalAtlState> {
    const current = await this.getAtlState(tenantId);
    const created: AtlEquipmentItem = {
      ...payload,
      id: `ATL-EQ-${Date.now()}`,
      status: 'IN_STOCK',
    };
    const next: PortalAtlState = {
      ...current,
      inventory: [...current.inventory, created],
    };
    await this.commitDomain(this.atlStateByTenant, tenantId, 'atl_robotics_state', next);
    return structuredClone(next);
  }

  async createAtlMocSession(
    tenantId: string,
    payload: Omit<MentorOfChangeSession, 'id' | 'sessionDate'>
  ): Promise<PortalAtlState> {
    const current = await this.getAtlState(tenantId);
    const created: MentorOfChangeSession = {
      ...payload,
      id: `MOC-${Date.now()}`,
      sessionDate: new Date().toISOString().split('T')[0],
    };
    const next: PortalAtlState = {
      ...current,
      mocSessions: [created, ...current.mocSessions],
    };
    await this.commitDomain(this.atlStateByTenant, tenantId, 'atl_robotics_state', next);
    return structuredClone(next);
  }

  // 20. Daily Bus Trip Sheets, Fuel Refills & Live Parent Delay Alerts
  async getTransportTripsState(tenantId: string): Promise<PortalTransportTripsState> {
    const state = await this.hydrateDomain(
      this.transportTripsByTenant,
      tenantId,
      'transport_trip_state',
      (): PortalTransportTripsState => ({
        trips: structuredClone(INITIAL_TRIP_SHEETS),
        fuelLogs: structuredClone(INITIAL_TRIP_FUEL_LOGS),
        alerts: structuredClone(INITIAL_TRANSPORT_ALERTS),
      })
    );
    return structuredClone(state);
  }

  async dispatchTransportTrip(
    tenantId: string,
    payload: {
      busId: string;
      registrationNo: string;
      routeNumber: string;
      shift: TripShift;
      driverName: string;
      conductorName: string;
      breathalyzerTest: 'PASS' | 'FAIL';
      odometerStartKm: number;
      departureTime: string;
      studentsBoardedCount: number;
      busCapacity: number;
    }
  ): Promise<{ created: TransportTripSheet; state: PortalTransportTripsState }> {
    const current = await this.getTransportTripsState(tenantId);
    const created = dispatchTripSheet({
      ...payload,
      tripDate: new Date().toISOString().split('T')[0],
      driverFitnessVerifiedBy: 'Security Lead R.P. Yadav',
    });
    const next: PortalTransportTripsState = {
      ...current,
      trips: [created, ...current.trips],
    };
    await this.commitDomain(this.transportTripsByTenant, tenantId, 'transport_trip_state', next);
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async concludeTransportTrip(
    tenantId: string,
    tripId: string,
    endKm: number,
    arrivalTime: string
  ): Promise<{ finished: TransportTripSheet; state: PortalTransportTripsState }> {
    const current = await this.getTransportTripsState(tenantId);
    const target = current.trips.find((t) => t.id === tripId);
    if (!target) {
      throw new Error('Selected bus trip manifest not found.');
    }
    const finished = concludeTripSheet(target, endKm, arrivalTime);
    const next: PortalTransportTripsState = {
      ...current,
      trips: current.trips.map((t) => (t.id === finished.id ? finished : t)),
    };
    await this.commitDomain(this.transportTripsByTenant, tenantId, 'transport_trip_state', next);
    return { finished: structuredClone(finished), state: structuredClone(next) };
  }

  async logTransportTripFuel(
    tenantId: string,
    payload: {
      busId: string;
      registrationNo: string;
      odometerKmAtRefill: number;
      litresFilled: number;
      pricePerLitre: number;
      fuelBunkBillNo: string;
      driverSignOff: string;
    }
  ): Promise<{ created: FuelRefillLog; state: PortalTransportTripsState }> {
    const current = await this.getTransportTripsState(tenantId);
    const lastLog = current.fuelLogs.find((f) => f.busId === payload.busId);
    const created = logFuelRefill({
      ...payload,
      refillDate: new Date().toISOString().split('T')[0],
      previousOdometerKm: lastLog?.odometerKmAtRefill,
    });
    const next: PortalTransportTripsState = {
      ...current,
      fuelLogs: [created, ...current.fuelLogs],
    };
    await this.commitDomain(this.transportTripsByTenant, tenantId, 'transport_trip_state', next);
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async createTransportAlertRecord(
    tenantId: string,
    payload:
      | {
          kind: 'DELAY';
          routeId: string;
          busNumber: string;
          delayMinutes: number;
          reason: DelayReason;
          customNote: string;
          affectedStops: string[];
        }
      | { kind: 'GEOFENCE'; routeId: string; busNumber: string; stopName: string }
      | { kind: 'SPEED'; routeId: string; busNumber: string; currentSpeedKmh: number }
  ): Promise<{ created: TransportAlert | null; state: PortalTransportTripsState }> {
    const current = await this.getTransportTripsState(tenantId);
    let created: TransportAlert | null = null;
    if (payload.kind === 'DELAY') {
      created = createDelayBroadcast({
        routeId: payload.routeId,
        busNumber: payload.busNumber,
        delayMinutes: payload.delayMinutes,
        reason: payload.reason,
        customNote: payload.customNote,
        affectedStops:
          payload.affectedStops.length > 0 ? payload.affectedStops : ['All Route Stops'],
        broadcastBy: 'Transport Control Room Supervisor',
      });
    } else if (payload.kind === 'GEOFENCE') {
      const geo = evaluateGeofenceProximity({
        distanceToStopMeters: 450,
        busNumber: payload.busNumber,
        routeId: payload.routeId,
        stopName: payload.stopName,
      });
      created = geo.alert ?? null;
    } else {
      const speedCheck = evaluateSpeedCompliance({
        currentSpeedKmh: payload.currentSpeedKmh,
        busNumber: payload.busNumber,
        routeId: payload.routeId,
        speedLimitKmh: 40,
      });
      created = speedCheck.speedAlert ?? null;
    }

    if (!created) {
      return { created: null, state: structuredClone(current) };
    }
    const next: PortalTransportTripsState = {
      ...current,
      alerts: [created, ...current.alerts],
    };
    await this.commitDomain(this.transportTripsByTenant, tenantId, 'transport_trip_state', next);
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  // 21. Career Counseling, RIASEC Profiling & University Applications
  async getCareerProfiles(tenantId: string): Promise<StudentCounselingProfile[]> {
    const list = await this.hydrateDomain(
      this.careerProfilesByTenant,
      tenantId,
      'career_counseling_profiles',
      (): StudentCounselingProfile[] => structuredClone(INITIAL_COUNSELING_STUDENTS)
    );
    return structuredClone(list);
  }

  async updateCareerStudentRiasec(
    tenantId: string,
    studentId: string,
    dimension: RIASECDimension,
    value: number
  ): Promise<StudentCounselingProfile[]> {
    const current = await this.getCareerProfiles(tenantId);
    const next = current.map((s) =>
      s.studentId === studentId
        ? {
            ...s,
            riasecScores: { ...s.riasecScores, [dimension]: Math.min(100, Math.max(0, value)) },
          }
        : s
    );
    await this.commitDomain(this.careerProfilesByTenant, tenantId, 'career_counseling_profiles', next);
    return structuredClone(next);
  }

  async toggleCareerAppChecklist(
    tenantId: string,
    studentId: string,
    appId: string,
    field:
      | 'sopDrafted'
      | 'lorRequested'
      | 'lorReceived'
      | 'entranceScoreUploaded'
      | 'applicationFeePaid'
  ): Promise<StudentCounselingProfile[]> {
    const current = await this.getCareerProfiles(tenantId);
    const next = current.map((s) =>
      s.studentId === studentId
        ? {
            ...s,
            applications: s.applications.map((app) =>
              app.id === appId ? { ...app, [field]: !app[field] } : app
            ),
          }
        : s
    );
    await this.commitDomain(this.careerProfilesByTenant, tenantId, 'career_counseling_profiles', next);
    return structuredClone(next);
  }

  async addCareerMockScore(
    tenantId: string,
    studentId: string,
    score: Omit<EntranceMockScore, 'id' | 'studentId'>
  ): Promise<StudentCounselingProfile[]> {
    const current = await this.getCareerProfiles(tenantId);
    const created: EntranceMockScore = {
      ...score,
      id: `MOCK-${Date.now()}`,
      studentId,
    };
    const next = current.map((s) =>
      s.studentId === studentId ? { ...s, latestMockScores: [created, ...s.latestMockScores] } : s
    );
    await this.commitDomain(this.careerProfilesByTenant, tenantId, 'career_counseling_profiles', next);
    return structuredClone(next);
  }

  async addCareerUniversityApp(
    tenantId: string,
    studentId: string,
    app: Omit<
      UniversityApplication,
      | 'id'
      | 'studentId'
      | 'sopDrafted'
      | 'lorRequested'
      | 'lorReceived'
      | 'entranceScoreUploaded'
      | 'applicationFeePaid'
      | 'submissionStatus'
    >
  ): Promise<StudentCounselingProfile[]> {
    const current = await this.getCareerProfiles(tenantId);
    const created: UniversityApplication = {
      ...app,
      id: `APP-${Date.now()}`,
      studentId,
      sopDrafted: false,
      lorRequested: false,
      lorReceived: false,
      entranceScoreUploaded: false,
      applicationFeePaid: false,
      submissionStatus: 'Drafting',
    };
    const next = current.map((s) =>
      s.studentId === studentId ? { ...s, applications: [...s.applications, created] } : s
    );
    await this.commitDomain(this.careerProfilesByTenant, tenantId, 'career_counseling_profiles', next);
    return structuredClone(next);
  }

  async addCareerCounselingSession(
    tenantId: string,
    studentId: string,
    session: Omit<CounselingSession, 'id' | 'studentId' | 'sessionDate' | 'status'>
  ): Promise<StudentCounselingProfile[]> {
    const current = await this.getCareerProfiles(tenantId);
    const created: CounselingSession = {
      ...session,
      id: `CS-${Date.now()}`,
      studentId,
      sessionDate: new Date().toISOString().split('T')[0],
      status: 'Completed',
    };
    const next = current.map((s) =>
      s.studentId === studentId
        ? { ...s, counselingHistory: [created, ...s.counselingHistory] }
        : s
    );
    await this.commitDomain(this.careerProfilesByTenant, tenantId, 'career_counseling_profiles', next);
    return structuredClone(next);
  }

  // 22. Student Council Ballots, Sports Meet Heats & RTE 25% Quota Compliance
  async getStudentCouncilState(tenantId: string): Promise<PortalStudentCouncilState> {
    const state = await this.hydrateDomain(
      this.studentCouncilByTenant,
      tenantId,
      'student_council_state',
      (): PortalStudentCouncilState => ({
        candidates: structuredClone(INITIAL_COUNCIL_CANDIDATES),
        ballots: structuredClone(INITIAL_STUDENT_BALLOTS),
      })
    );
    return structuredClone(state);
  }

  async castStudentCouncilBallot(
    tenantId: string,
    payload: { voterAdmissionNo: string; postId: CouncilPost; candidateId: string }
  ): Promise<PortalStudentCouncilState> {
    const current = await this.getStudentCouncilState(tenantId);
    const { updatedCandidates, newBallot } = castCouncilVote({
      voterAdmissionNo: payload.voterAdmissionNo,
      postId: payload.postId,
      candidateId: payload.candidateId,
      candidates: current.candidates,
      existingBallots: current.ballots,
    });
    const next: PortalStudentCouncilState = {
      candidates: updatedCandidates,
      ballots: [newBallot, ...current.ballots],
    };
    await this.commitDomain(this.studentCouncilByTenant, tenantId, 'student_council_state', next);
    return structuredClone(next);
  }

  async getSportsMeetState(tenantId: string): Promise<PortalSportsMeetState> {
    const state = await this.hydrateDomain(
      this.sportsMeetByTenant,
      tenantId,
      'sports_meet_state',
      (): PortalSportsMeetState => ({
        heats: structuredClone(INITIAL_RACE_HEATS),
        tallies: structuredClone(INITIAL_SPORTS_TALLIES),
      })
    );
    return structuredClone(state);
  }

  async recordSportsHeatResult(
    tenantId: string,
    heatId: string,
    finishOrder: Array<{ athleteId: string; finishTimeOrDistance: string }>
  ): Promise<PortalSportsMeetState> {
    const current = await this.getSportsMeetState(tenantId);
    const targetHeat = current.heats.find((h) => h.id === heatId);
    if (!targetHeat) {
      throw new Error('Selected sports heat not found.');
    }
    const isRelay = targetHeat.id.includes('relay');
    const { updatedHeat, housePoints } = recordHeatResults(targetHeat, finishOrder, isRelay);
    const nextTallies = structuredClone(current.tallies);
    (Object.keys(housePoints) as HouseName[]).forEach((h) => {
      nextTallies[h] = {
        ...nextTallies[h],
        points: nextTallies[h].points + housePoints[h],
        gold: housePoints[h] >= (isRelay ? 10 : 5) ? nextTallies[h].gold + 1 : nextTallies[h].gold,
        silver:
          housePoints[h] === (isRelay ? 6 : 3) ? nextTallies[h].silver + 1 : nextTallies[h].silver,
        bronze:
          housePoints[h] === (isRelay ? 2 : 1) ? nextTallies[h].bronze + 1 : nextTallies[h].bronze,
      };
    });
    const next: PortalSportsMeetState = {
      heats: current.heats.map((h) => (h.id === updatedHeat.id ? updatedHeat : h)),
      tallies: nextTallies,
    };
    await this.commitDomain(this.sportsMeetByTenant, tenantId, 'sports_meet_state', next);
    return structuredClone(next);
  }

  async getRteApplicants(tenantId: string): Promise<RteApplicant[]> {
    const list = await this.hydrateDomain(
      this.rteApplicantsByTenant,
      tenantId,
      'rte_quota_applicants',
      (): RteApplicant[] => structuredClone(INITIAL_RTE_APPLICANTS)
    );
    return structuredClone(list);
  }

  async verifyRteApplicantRecord(tenantId: string, applicantId: string): Promise<RteApplicant[]> {
    const current = await this.getRteApplicants(tenantId);
    const next = current.map((a) => {
      if (a.id !== applicantId) return a;
      const res = verifyRteApplicant(a);
      return { ...a, verificationStatus: res.status };
    });
    await this.commitDomain(this.rteApplicantsByTenant, tenantId, 'rte_quota_applicants', next);
    return structuredClone(next);
  }

  async confirmRteAdmissionRecord(tenantId: string, applicantId: string): Promise<RteApplicant[]> {
    const current = await this.getRteApplicants(tenantId);
    const next = current.map((a) =>
      a.id === applicantId ? { ...a, allocationStatus: 'ADMISSION_CONFIRMED' as const } : a
    );
    await this.commitDomain(this.rteApplicantsByTenant, tenantId, 'rte_quota_applicants', next);
    return structuredClone(next);
  }

  async executeRteDrawOfLots(
    tenantId: string,
    mandatoryRteSeats: number
  ): Promise<{ allottedCount: number; applicants: RteApplicant[] }> {
    const current = await this.getRteApplicants(tenantId);
    const { allotted, waitlisted } = runRteDrawOfLots(current, mandatoryRteSeats);
    const combined = [...allotted, ...waitlisted];
    const map = new Map(combined.map((c) => [c.id, c]));
    const next = current.map((a) => {
      const updated = map.get(a.id);
      if (!updated) return a;
      if (a.allocationStatus === 'ADMISSION_CONFIRMED') {
        return { ...updated, allocationStatus: 'ADMISSION_CONFIRMED' as const };
      }
      return updated;
    });
    await this.commitDomain(this.rteApplicantsByTenant, tenantId, 'rte_quota_applicants', next);
    return { allottedCount: allotted.length, applicants: structuredClone(next) };
  }

  async getNepLessonPlans(tenantId: string): Promise<NepLessonPlan[]> {
    const plans = await this.hydrateDomain<NepLessonPlan[]>(
      this.nepLessonPlansByTenant,
      tenantId,
      'nep_lesson_plans',
      () => structuredClone(INITIAL_NEP_LESSON_PLANS)
    );
    return structuredClone(plans);
  }

  async createNepLessonPlan(
    tenantId: string,
    payload: Omit<NepLessonPlan, 'id' | 'code' | 'status' | 'submittedDate'>
  ): Promise<{ created: NepLessonPlan; plans: NepLessonPlan[] }> {
    const current = await this.getNepLessonPlans(tenantId);
    const seq = 101 + current.length;
    const prefix = payload.subject.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'LP');
    const created: NepLessonPlan = {
      ...payload,
      id: `lp-${Date.now()}-${seq}`,
      code: `LP-2026-${prefix}-${seq}`,
      status: 'submitted',
      submittedDate: new Date().toISOString().split('T')[0],
    };
    const next = [created, ...current];
    await this.commitDomain(this.nepLessonPlansByTenant, tenantId, 'nep_lesson_plans', next);
    return { created: structuredClone(created), plans: structuredClone(next) };
  }

  async submitNepLessonPlan(tenantId: string, planId: string): Promise<NepLessonPlan[]> {
    const current = await this.getNepLessonPlans(tenantId);
    const next = current.map((p) =>
      p.id === planId
        ? {
            ...p,
            status: 'submitted' as const,
            submittedDate: new Date().toISOString().split('T')[0],
          }
        : p
    );
    await this.commitDomain(this.nepLessonPlansByTenant, tenantId, 'nep_lesson_plans', next);
    return structuredClone(next);
  }

  async reviewNepLessonPlan(
    tenantId: string,
    payload: {
      planId: string;
      decision: 'approved' | 'revision_requested';
      reviewerName: string;
      remarks: string;
    }
  ): Promise<NepLessonPlan[]> {
    const current = await this.getNepLessonPlans(tenantId);
    const next = current.map((p) =>
      p.id === payload.planId
        ? reviewNepLessonPlanEngine(
            p,
            payload.decision,
            payload.reviewerName,
            payload.remarks || 'Reviewed & verified.'
          )
        : p
    );
    await this.commitDomain(this.nepLessonPlansByTenant, tenantId, 'nep_lesson_plans', next);
    return structuredClone(next);
  }

  async getShwpWellnessState(tenantId: string): Promise<PortalShwpWellnessState> {
    const state = await this.hydrateDomain<PortalShwpWellnessState>(
      this.shwpWellnessByTenant,
      tenantId,
      'shwp_wellness_state',
      () => ({
        sessions: structuredClone(INITIAL_WELLNESS_SESSIONS),
        educators: structuredClone(INITIAL_PEER_EDUCATORS),
        queries: structuredClone(INITIAL_ANONYMOUS_QUERIES),
      })
    );
    return structuredClone(state);
  }

  async scheduleShwpSession(
    tenantId: string,
    session: Omit<WellnessSession, 'id' | 'status'>
  ): Promise<PortalShwpWellnessState> {
    const current = await this.getShwpWellnessState(tenantId);
    const created: WellnessSession = {
      ...session,
      id: `ws-${Date.now().toString().slice(-6)}`,
      status: 'scheduled',
    };
    const next: PortalShwpWellnessState = {
      ...current,
      sessions: [created, ...current.sessions],
    };
    await this.commitDomain(this.shwpWellnessByTenant, tenantId, 'shwp_wellness_state', next);
    return structuredClone(next);
  }

  async markShwpSessionConducted(
    tenantId: string,
    sessionId: string
  ): Promise<PortalShwpWellnessState> {
    const current = await this.getShwpWellnessState(tenantId);
    const next: PortalShwpWellnessState = {
      ...current,
      sessions: current.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, status: 'conducted' as const, studentAttendance: Math.max(s.studentAttendance, 68) }
          : s
      ),
    };
    await this.commitDomain(this.shwpWellnessByTenant, tenantId, 'shwp_wellness_state', next);
    return structuredClone(next);
  }

  async submitShwpAnonymousQuery(
    tenantId: string,
    payload: { grade: string; theme: AnonymousQueryBoxItem['theme']; queryText: string }
  ): Promise<PortalShwpWellnessState> {
    const current = await this.getShwpWellnessState(tenantId);
    const created: AnonymousQueryBoxItem = {
      id: `aq-${Date.now().toString().slice(-6)}`,
      dateSubmitted: new Date().toISOString().split('T')[0],
      grade: payload.grade,
      theme: payload.theme,
      queryText: payload.queryText.trim(),
      status: 'pending',
    };
    const next: PortalShwpWellnessState = {
      ...current,
      queries: [created, ...current.queries],
    };
    await this.commitDomain(this.shwpWellnessByTenant, tenantId, 'shwp_wellness_state', next);
    return structuredClone(next);
  }

  async resolveShwpAnonymousQuery(
    tenantId: string,
    payload: {
      queryId: string;
      counselorResponse: string;
      status: 'addressed_in_class' | 'referred_for_1on1';
    }
  ): Promise<PortalShwpWellnessState> {
    const current = await this.getShwpWellnessState(tenantId);
    const next: PortalShwpWellnessState = {
      ...current,
      queries: current.queries.map((q) =>
        q.id === payload.queryId
          ? {
              ...q,
              counselorResponse: payload.counselorResponse.trim(),
              status: payload.status,
              resolvedDate: new Date().toISOString().split('T')[0],
            }
          : q
      ),
    };
    await this.commitDomain(this.shwpWellnessByTenant, tenantId, 'shwp_wellness_state', next);
    return structuredClone(next);
  }

  async incrementShwpPeerCircle(
    tenantId: string,
    educatorId: string
  ): Promise<PortalShwpWellnessState> {
    const current = await this.getShwpWellnessState(tenantId);
    const next: PortalShwpWellnessState = {
      ...current,
      educators: current.educators.map((item) =>
        item.id === educatorId
          ? {
              ...item,
              sessionsFacilitated: item.sessionsFacilitated + 1,
              trainingBadgeLevel:
                item.sessionsFacilitated + 1 >= 5
                  ? ('Master Peer Leader' as const)
                  : item.trainingBadgeLevel,
            }
          : item
      ),
    };
    await this.commitDomain(this.shwpWellnessByTenant, tenantId, 'shwp_wellness_state', next);
    return structuredClone(next);
  }

  async getTransportRouteCatalog(tenantId: string): Promise<TransportRouteRecord[]> {
    const routes = await this.hydrateDomain<TransportRouteRecord[]>(
      this.transportRoutesByTenant,
      tenantId,
      'transport_routes_state',
      () => structuredClone(INITIAL_TRANSPORT_ROUTES)
    );
    return structuredClone(routes);
  }

  async addTransportRouteStop(
    tenantId: string,
    payload: {
      routeId: string;
      stopName: string;
      landmark: string;
      morningPickupTime: string;
      afternoonDropTime: string;
      distanceFromSchoolKm: number;
      enrolledStudentsCount: number;
    }
  ): Promise<{ route: TransportRouteRecord | null; routes: TransportRouteRecord[] }> {
    const current = await this.getTransportRouteCatalog(tenantId);
    let updatedRoute: TransportRouteRecord | null = null;
    const next = current.map((route) => {
      if (route.routeId !== payload.routeId) return route;
      updatedRoute = addStopToRoute(route, {
        stopName: payload.stopName.trim(),
        landmark: payload.landmark.trim(),
        morningPickupTime: payload.morningPickupTime.trim() || '07:15 AM',
        afternoonDropTime: payload.afternoonDropTime.trim() || '02:20 PM',
        distanceFromSchoolKm: payload.distanceFromSchoolKm,
        enrolledStudentsCount: payload.enrolledStudentsCount,
      });
      return updatedRoute;
    });
    if (updatedRoute) {
      await this.commitDomain(this.transportRoutesByTenant, tenantId, 'transport_routes_state', next);
    }
    return { route: updatedRoute ? structuredClone(updatedRoute) : null, routes: structuredClone(next) };
  }

  async getSafetyAuditChecklist(tenantId: string): Promise<SafetyAuditItem[]> {
    const items = await this.hydrateDomain<SafetyAuditItem[]>(
      this.safetyAuditByTenant,
      tenantId,
      'pocso_audit_checklist',
      () => structuredClone(INITIAL_SAFETY_CHECKLIST)
    );
    return structuredClone(items);
  }

  async toggleSafetyAuditItem(tenantId: string, checkId: string): Promise<SafetyAuditItem[]> {
    const current = await this.getSafetyAuditChecklist(tenantId);
    const today = new Date().toISOString().split('T')[0];
    const next = current.map((c) =>
      c.id === checkId
        ? {
            ...c,
            isCompliant: !c.isCompliant,
            lastAuditedDate: today,
            auditorNotes: !c.isCompliant
              ? 'Re-verified compliant by Child Protection Officer'
              : 'Flagged for immediate corrective rectification',
          }
        : c
    );
    await this.commitDomain(this.safetyAuditByTenant, tenantId, 'pocso_audit_checklist', next);
    return structuredClone(next);
  }

  async getBoardLocCandidates(tenantId: string): Promise<LOCCandidate[]> {
    const candidates = await this.hydrateDomain<LOCCandidate[]>(
      this.boardLocCandidatesByTenant,
      tenantId,
      'board_loc_candidates',
      () => structuredClone(INITIAL_LOC_CANDIDATES)
    );
    return structuredClone(candidates);
  }

  async updateBoardLocCredentials(
    tenantId: string,
    candidateId: string,
    udisePEN: string,
    aadharNumber: string
  ): Promise<LOCCandidate[]> {
    const current = await this.getBoardLocCandidates(tenantId);
    const next = current.map((c) => {
      if (c.id !== candidateId) return c;
      const updated = { ...c, udisePEN: udisePEN.trim(), aadharNumber: aadharNumber.trim() };
      const val = validateCandidateLOC(updated);
      return {
        ...updated,
        validationStatus: val.isValid ? ('verified' as const) : ('data_error' as const),
        validationErrors: val.errors,
        feeAmount: val.calculatedFee,
      };
    });
    await this.commitDomain(this.boardLocCandidatesByTenant, tenantId, 'board_loc_candidates', next);
    return structuredClone(next);
  }

  async toggleBoardLocVerification(
    tenantId: string,
    candidateId: string,
    field: 'photoWithDateVerified' | 'signatureVerified'
  ): Promise<LOCCandidate[]> {
    const current = await this.getBoardLocCandidates(tenantId);
    const next = current.map((c) => {
      if (c.id !== candidateId) return c;
      const updated = { ...c, [field]: !c[field] };
      const val = validateCandidateLOC(updated);
      return {
        ...updated,
        validationStatus: val.isValid ? ('verified' as const) : ('data_error' as const),
        validationErrors: val.errors,
        feeAmount: val.calculatedFee,
      };
    });
    await this.commitDomain(this.boardLocCandidatesByTenant, tenantId, 'board_loc_candidates', next);
    return structuredClone(next);
  }

  async fixBoardLocMathConflict(tenantId: string, candidateId: string): Promise<LOCCandidate[]> {
    const current = await this.getBoardLocCandidates(tenantId);
    const next = current.map((c) => {
      if (c.id !== candidateId) return c;
      const cleanedSubjects = c.subjects.filter((s) => s.code !== '241');
      if (!cleanedSubjects.some((s) => s.code === '087')) {
        cleanedSubjects.push({
          code: '087',
          name: 'SOCIAL SCIENCE',
          type: 'compulsory',
          hasPractical: false,
        });
      }
      if (!cleanedSubjects.some((s) => s.code === '002' || s.code === '085')) {
        cleanedSubjects.push({
          code: '002',
          name: 'HINDI COURSE-A',
          type: 'compulsory',
          hasPractical: false,
        });
      }
      const updated = {
        ...c,
        subjects: cleanedSubjects,
        udisePEN: '21300450013',
        aadharNumber: '998877665544',
        photoWithDateVerified: true,
        signatureVerified: true,
      };
      const val = validateCandidateLOC(updated);
      return {
        ...updated,
        validationStatus: val.isValid ? ('verified' as const) : ('data_error' as const),
        validationErrors: val.errors,
        feeAmount: val.calculatedFee,
      };
    });
    await this.commitDomain(this.boardLocCandidatesByTenant, tenantId, 'board_loc_candidates', next);
    return structuredClone(next);
  }

  async approveBoardLocCandidate(tenantId: string, candidateId: string): Promise<LOCCandidate[]> {
    const current = await this.getBoardLocCandidates(tenantId);
    const next = current.map((c) =>
      c.id === candidateId && c.validationErrors.length === 0
        ? { ...c, validationStatus: 'approved_by_principal' as const }
        : c
    );
    await this.commitDomain(this.boardLocCandidatesByTenant, tenantId, 'board_loc_candidates', next);
    return structuredClone(next);
  }

  async getLibraryCirculationState(tenantId: string): Promise<PortalLibraryState> {
    const state = await this.hydrateDomain<PortalLibraryState>(
      this.libraryCirculationByTenant,
      tenantId,
      'library_circulation_state',
      () => ({
        loans: structuredClone(INITIAL_LIBRARY_LOANS),
        catalog: structuredClone(INITIAL_LIBRARY_CATALOG),
      })
    );
    return structuredClone(state);
  }

  async issueLibraryLoan(
    tenantId: string,
    payload: { bookTitle: string; borrowerLabel: string }
  ): Promise<{ created: BookLoan; state: PortalLibraryState }> {
    const current = await this.getLibraryCirculationState(tenantId);
    const borrowerName = payload.borrowerLabel.split('(')[0].trim() || 'Student Borrower';
    const borrowerCode = payload.borrowerLabel.match(/\((.*?)\)/)?.[1] || 'DPGA/2026/001';
    const borrowerType: 'student' | 'staff' = borrowerCode.includes('-T') ? 'staff' : 'student';

    const existingActiveCount = current.loans.filter(
      (l) => l.borrowerCode === borrowerCode && l.status !== 'returned'
    ).length;
    const unpaidFines = current.loans
      .filter((l) => l.borrowerCode === borrowerCode && !l.finePaid)
      .reduce((sum, l) => sum + l.fineAmount, 0);

    const eligibility = validateBorrowerEligibility(borrowerType, existingActiveCount, unpaidFines);
    if (!eligibility.isEligible) {
      throw new Error(eligibility.reason || 'Borrower ineligible for checkout.');
    }

    const today = new Date();
    const due = new Date();
    due.setDate(today.getDate() + 14);
    const seq = 120 + current.loans.length + 1;
    const created: BookLoan = {
      id: `loan-${Date.now()}-${seq}`,
      bookId: `book-${seq}`,
      bookTitle: payload.bookTitle,
      accessionNumber: `ACC/LIB/2026/${seq}`,
      borrowerId: `${borrowerType}-${seq}`,
      borrowerName,
      borrowerType,
      borrowerCode,
      issueDate: today.toISOString().split('T')[0],
      dueDate: due.toISOString().split('T')[0],
      status: 'active',
      fineAmount: 0,
      finePaid: false,
    };

    const normalizedTitle = payload.bookTitle.trim().toLowerCase();
    const nextCatalog = current.catalog.map((b) =>
      b.title.toLowerCase() === normalizedTitle || normalizedTitle.includes(b.title.toLowerCase())
        ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) }
        : b
    );
    await this.adjustLibraryBookCopies(tenantId, payload.bookTitle, -1);

    const next: PortalLibraryState = {
      loans: [created, ...current.loans],
      catalog: nextCatalog,
    };
    await this.commitDomain(
      this.libraryCirculationByTenant,
      tenantId,
      'library_circulation_state',
      next
    );
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async returnLibraryLoan(
    tenantId: string,
    loanId: string
  ): Promise<{ fineCollected: number; state: PortalLibraryState }> {
    const current = await this.getLibraryCirculationState(tenantId);
    const target = current.loans.find((l) => l.id === loanId);
    if (!target) {
      throw new Error('Library loan record not found.');
    }
    const todayIso = new Date().toISOString().split('T')[0];
    const fineAudit = calculateOverdueFine(target.dueDate, todayIso);
    const fineCollected = Math.max(target.fineAmount || 0, fineAudit.fineAmount || 0);

    const nextLoans = current.loans.map((l) =>
      l.id === loanId
        ? {
            ...l,
            status: 'returned' as const,
            returnDate: todayIso,
            fineAmount: fineCollected,
            finePaid: true,
          }
        : l
    );

    const normalizedTitle = target.bookTitle.trim().toLowerCase();
    const nextCatalog = current.catalog.map((b) =>
      b.title.toLowerCase() === normalizedTitle || normalizedTitle.includes(b.title.toLowerCase())
        ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) }
        : b
    );
    await this.adjustLibraryBookCopies(tenantId, target.bookTitle, 1);

    const next: PortalLibraryState = { loans: nextLoans, catalog: nextCatalog };
    await this.commitDomain(
      this.libraryCirculationByTenant,
      tenantId,
      'library_circulation_state',
      next
    );
    return { fineCollected, state: structuredClone(next) };
  }

  async renewLibraryLoan(
    tenantId: string,
    loanId: string,
    extraDays: 7 | 14
  ): Promise<{ nextDueDate: string; state: PortalLibraryState }> {
    const current = await this.getLibraryCirculationState(tenantId);
    const target = current.loans.find((l) => l.id === loanId);
    if (!target) {
      throw new Error('Library loan record not found.');
    }
    if (target.status === 'returned') {
      throw new Error('Cannot renew an already returned loan.');
    }
    if (target.status === 'overdue' && !target.finePaid && target.fineAmount > 0) {
      throw new Error(
        `Cannot renew "${target.bookTitle}": settle ₹${target.fineAmount} overdue fine at the Library Counter first.`
      );
    }

    const nextDue = new Date(target.dueDate);
    nextDue.setDate(nextDue.getDate() + extraDays);
    const nextDueDate = nextDue.toISOString().split('T')[0];

    const next: PortalLibraryState = {
      ...current,
      loans: current.loans.map((l) =>
        l.id === loanId ? { ...l, dueDate: nextDueDate, status: 'active' as const } : l
      ),
    };
    await this.commitDomain(
      this.libraryCirculationByTenant,
      tenantId,
      'library_circulation_state',
      next
    );
    return { nextDueDate, state: structuredClone(next) };
  }

  async reserveStudentLibraryBook(
    tenantId: string,
    payload: { bookId: string; borrowerName: string; borrowerCode: string }
  ): Promise<{ created: BookLoan; state: PortalLibraryState }> {
    const current = await this.getLibraryCirculationState(tenantId);
    const book = current.catalog.find((b) => b.id === payload.bookId);
    if (!book || book.availableCopies <= 0) {
      throw new Error('No available copies left for reservation.');
    }

    const activeCount = current.loans.filter(
      (l) => l.borrowerCode === payload.borrowerCode && l.status !== 'returned'
    ).length;
    const unpaidFines = current.loans
      .filter((l) => l.borrowerCode === payload.borrowerCode && !l.finePaid)
      .reduce((sum, l) => sum + l.fineAmount, 0);

    const eligibility = validateBorrowerEligibility('student', activeCount, unpaidFines);
    if (!eligibility.isEligible) {
      throw new Error(eligibility.reason || 'Student borrowing limit or fine threshold reached.');
    }

    const today = new Date();
    const due = new Date();
    due.setDate(today.getDate() + 14);
    const seq = 200 + current.loans.length + 1;
    const created: BookLoan = {
      id: `loan-${Date.now()}-${seq}`,
      bookId: book.id,
      bookTitle: book.title,
      accessionNumber: `ACC/RES/2026/${seq}`,
      borrowerId: payload.borrowerCode,
      borrowerName: payload.borrowerName,
      borrowerType: 'student',
      borrowerCode: payload.borrowerCode,
      issueDate: today.toISOString().split('T')[0],
      dueDate: due.toISOString().split('T')[0],
      status: 'active',
      fineAmount: 0,
      finePaid: false,
    };

    const next: PortalLibraryState = {
      loans: [created, ...current.loans],
      catalog: current.catalog.map((b) =>
        b.id === book.id ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
      ),
    };
    await this.adjustLibraryBookCopies(tenantId, book.title, -1);
    await this.commitDomain(
      this.libraryCirculationByTenant,
      tenantId,
      'library_circulation_state',
      next
    );
    return { created: structuredClone(created), state: structuredClone(next) };
  }

  async getInventoryStocks(tenantId: string): Promise<StockItem[]> {
    const stocks = await this.hydrateDomain<StockItem[]>(
      this.inventoryStocksByTenant,
      tenantId,
      'inventory_stocks_state',
      () => structuredClone(INITIAL_INVENTORY_STOCKS)
    );
    return structuredClone(stocks);
  }

  async raiseConsumablePurchaseOrder(
    tenantId: string,
    stockId: string
  ): Promise<{ po: PortalInventoryPoResult; stocks: StockItem[] }> {
    const current = await this.getInventoryStocks(tenantId);
    const target = current.find((s) => s.id === stockId);
    if (!target) {
      throw new Error('Consumable stock item not found.');
    }
    const analysis = analyzeStockHealth(target);
    const orderQty = analysis.suggestedReorderQuantity || 500;
    const estCost = analysis.estimatedReorderCost || orderQty * target.unitCostRupees;
    const poNumber = `PO-2026-${4020 + current.reduce((acc, s) => acc + Math.round(s.currentStock), 0) % 9000}`;

    const next = current.map((s) =>
      s.id === stockId ? { ...s, currentStock: s.currentStock + orderQty } : s
    );
    await this.commitDomain(this.inventoryStocksByTenant, tenantId, 'inventory_stocks_state', next);
    return {
      po: {
        poNumber,
        orderQty,
        estCost,
        itemName: target.name,
        unit: target.unit,
      },
      stocks: structuredClone(next),
    };
  }

  async getDocumentDispatchRecords(tenantId: string): Promise<IssuedCertificateRecord[]> {
    const records = await this.hydrateDomain<IssuedCertificateRecord[]>(
      this.documentDispatchByTenant,
      tenantId,
      'document_studio_records',
      () => structuredClone(INITIAL_DISPATCH_RECORDS)
    );
    return structuredClone(records);
  }

  async issueDocumentDispatchRecord(
    tenantId: string,
    payload: {
      documentType: DocumentCategory;
      studentOrStaffId: string;
      recipientName: string;
      admissionOrEmployeeNo: string;
      className: string;
      academicSession: string;
      issuedBy: string;
      reasonOrRemarks: string;
    }
  ): Promise<{ created: IssuedCertificateRecord; records: IssuedCertificateRecord[] }> {
    const current = await this.getDocumentDispatchRecords(tenantId);
    const created = issueStudioDocument(payload);
    const next = [created, ...current];
    await this.commitDomain(
      this.documentDispatchByTenant,
      tenantId,
      'document_studio_records',
      next
    );
    return { created: structuredClone(created), records: structuredClone(next) };
  }

  async revokeDocumentDispatchRecord(
    tenantId: string,
    recordId: string,
    reason: string
  ): Promise<{ revokedRecord: IssuedCertificateRecord | null; records: IssuedCertificateRecord[] }> {
    const current = await this.getDocumentDispatchRecords(tenantId);
    const { updatedRecords, revokedRecord } = revokeStudioDocument(current, recordId, reason.trim());
    await this.commitDomain(
      this.documentDispatchByTenant,
      tenantId,
      'document_studio_records',
      updatedRecords
    );
    return {
      revokedRecord: revokedRecord ? structuredClone(revokedRecord) : null,
      records: structuredClone(updatedRecords),
    };
  }

  private async getHpcMap(tenantId: string): Promise<Record<string, HolisticProgressCard>> {
    return this.hydrateDomain<Record<string, HolisticProgressCard>>(
      this.holisticProgressByTenant,
      tenantId,
      'holistic_progress_cards',
      () => ({ [INITIAL_HPC_RECORDS[0].admissionNo]: structuredClone(INITIAL_HPC_RECORDS[0]) })
    );
  }

  async getHolisticProgressCard(
    tenantId: string,
    admissionNo?: string,
    studentName?: string,
    gradeSection?: string
  ): Promise<HolisticProgressCard> {
    const map = await this.getHpcMap(tenantId);
    const resolvedAdmNo = admissionNo || INITIAL_HPC_RECORDS[0].admissionNo;
    const existing = map[resolvedAdmNo];
    if (existing) {
      return structuredClone(existing);
    }
    const base = structuredClone(INITIAL_HPC_RECORDS[0]);
    return {
      ...base,
      admissionNo: resolvedAdmNo,
      studentName: studentName || base.studentName,
      gradeSection: gradeSection || base.gradeSection,
    };
  }

  async updateHpcTeacherAnecdotal(
    tenantId: string,
    admissionNo: string,
    payload: {
      teacherName: string;
      gradeSection: string;
      studentName: string;
      anecdotalNotes: string;
      overallHolisticSummary: string;
    }
  ): Promise<HolisticProgressCard> {
    const map = structuredClone(await this.getHpcMap(tenantId));
    const current = await this.getHolisticProgressCard(
      tenantId,
      admissionNo,
      payload.studentName,
      payload.gradeSection
    );
    const updated: HolisticProgressCard = {
      ...current,
      teacherAnecdotal: {
        teacherId: 'emp-002',
        teacherName: `${payload.teacherName} (Class Teacher)`,
        classSection: current.gradeSection,
        anecdotalNotes: payload.anecdotalNotes.trim(),
        keyStrengthsObserved: current.teacherAnecdotal?.keyStrengthsObserved || [
          'Analytical Rigor',
          'Empathetic Collaboration',
        ],
        recommendedFocusAreas: current.teacherAnecdotal?.recommendedFocusAreas || [
          'Descriptive Elaboration',
        ],
        overallHolisticSummary: payload.overallHolisticSummary.trim(),
      },
    };
    map[updated.admissionNo] = updated;
    await this.commitDomain(this.holisticProgressByTenant, tenantId, 'holistic_progress_cards', map);
    return structuredClone(updated);
  }

  async updateHpcStudentReflection(
    tenantId: string,
    admissionNo: string,
    payload: {
      studentName: string;
      gradeSection: string;
      favoriteLearningExperience: string;
      challengeOvercome: string;
      personalGoalForNextTerm: string;
    }
  ): Promise<HolisticProgressCard> {
    const map = structuredClone(await this.getHpcMap(tenantId));
    const current = await this.getHolisticProgressCard(
      tenantId,
      admissionNo,
      payload.studentName,
      payload.gradeSection
    );
    const updated: HolisticProgressCard = {
      ...current,
      selfAssessment: {
        favoriteLearningExperience: payload.favoriteLearningExperience.trim(),
        challengeOvercome: payload.challengeOvercome.trim(),
        personalGoalForNextTerm: payload.personalGoalForNextTerm.trim(),
        confidenceRating: 5,
        selfValues: ['Curiosity', 'Kindness', 'Perseverance'],
      },
    };
    map[updated.admissionNo] = updated;
    await this.commitDomain(this.holisticProgressByTenant, tenantId, 'holistic_progress_cards', map);
    return structuredClone(updated);
  }

  async updateHpcParentObservation(
    tenantId: string,
    admissionNo: string,
    payload: {
      studentName: string;
      gradeSection: string;
      homeHabitsObservation: string;
      hobbiesAndCreativePursuits: string;
    }
  ): Promise<HolisticProgressCard> {
    const map = structuredClone(await this.getHpcMap(tenantId));
    const current = await this.getHolisticProgressCard(
      tenantId,
      admissionNo,
      payload.studentName,
      payload.gradeSection
    );
    const updated: HolisticProgressCard = {
      ...current,
      parentObservation: {
        homeHabitsObservation: payload.homeHabitsObservation.trim(),
        hobbiesAndCreativePursuits: payload.hobbiesAndCreativePursuits.trim(),
        screenTimeBalanceRating: 'BALANCED',
        parentSignOff: true,
        signedAt: new Date().toISOString().split('T')[0],
      },
    };
    map[updated.admissionNo] = updated;
    await this.commitDomain(this.holisticProgressByTenant, tenantId, 'holistic_progress_cards', map);
    return structuredClone(updated);
  }

  async finalizeHpcCard(
    tenantId: string,
    admissionNo: string
  ): Promise<HolisticProgressCard> {
    const map = structuredClone(await this.getHpcMap(tenantId));
    const current = await this.getHolisticProgressCard(tenantId, admissionNo);
    const res = finalizeHolisticProgressCard(current);
    if (!res.success) {
      throw new Error(res.error || 'Cannot finalize incomplete Holistic Progress Card.');
    }
    map[res.updatedHpc.admissionNo] = res.updatedHpc;
    await this.commitDomain(this.holisticProgressByTenant, tenantId, 'holistic_progress_cards', map);
    return structuredClone(res.updatedHpc);
  }
}

export const repository = new ErpRepository();
