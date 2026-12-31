export interface SchoolHoliday {
  id: string;
  name: string;
  category: 'Gazetted' | 'Restricted' | 'Vacation' | 'Institutional';
  startDate: string;
  endDate: string;
  totalDays: number;
  applicableTo: 'All School' | 'Students Only' | 'Pre-Primary Only' | 'Staff Only';
  isAttendanceLinked: boolean;
}

export const INITIAL_SCHOOL_HOLIDAYS: SchoolHoliday[] = [
  {
    id: 'h-1',
    name: 'Republic Day',
    category: 'Gazetted',
    startDate: '2026-01-26',
    endDate: '2026-01-26',
    totalDays: 1,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-2',
    name: 'Maha Shivratri',
    category: 'Restricted',
    startDate: '2026-02-15',
    endDate: '2026-02-15',
    totalDays: 1,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-3',
    name: 'Holi (Festival of Colors)',
    category: 'Gazetted',
    startDate: '2026-03-04',
    endDate: '2026-03-05',
    totalDays: 2,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-4',
    name: 'Id-ul-Fitr',
    category: 'Gazetted',
    startDate: '2026-03-21',
    endDate: '2026-03-21',
    totalDays: 1,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-5',
    name: 'Annual Summer Vacation',
    category: 'Vacation',
    startDate: '2026-05-18',
    endDate: '2026-06-30',
    totalDays: 44,
    applicableTo: 'Students Only',
    isAttendanceLinked: true,
  },
  {
    id: 'h-6',
    name: 'Independence Day',
    category: 'Gazetted',
    startDate: '2026-08-15',
    endDate: '2026-08-15',
    totalDays: 1,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-7',
    name: 'Mahatma Gandhi Birthday',
    category: 'Gazetted',
    startDate: '2026-10-02',
    endDate: '2026-10-02',
    totalDays: 1,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-8',
    name: 'Dussehra (Vijay Dashami)',
    category: 'Gazetted',
    startDate: '2026-10-20',
    endDate: '2026-10-21',
    totalDays: 2,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-9',
    name: 'Diwali (Deepavali & Govardhan Puja)',
    category: 'Gazetted',
    startDate: '2026-11-08',
    endDate: '2026-11-10',
    totalDays: 3,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-10',
    name: 'Guru Nanak Jayanti',
    category: 'Gazetted',
    startDate: '2026-11-24',
    endDate: '2026-11-24',
    totalDays: 1,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
  {
    id: 'h-11',
    name: 'Christmas Day & Winter Break',
    category: 'Vacation',
    startDate: '2026-12-25',
    endDate: '2027-01-02',
    totalDays: 9,
    applicableTo: 'All School',
    isAttendanceLinked: true,
  },
];
