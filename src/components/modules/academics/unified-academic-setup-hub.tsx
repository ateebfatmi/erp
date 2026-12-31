'use client';

import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useEscapeKey } from '@/lib/hooks/use-escape-key';
import {
  GraduationCap,
  Layers,
  BookOpen,
  Trophy,
  Plus,
  DoorOpen,
  Sparkles,
  X,
} from 'lucide-react';
import { SubTabBar, SubTabItem } from '@/components/ui/sub-tab-bar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';

export type AcademicSetupTabId = 'classes' | 'subjects' | 'houses' | 'rooms';

export interface ClassSectionRecord {
  id: string;
  className: string;
  sectionName: string;
  capacity: number;
  enrolled: number;
  classTeacher: string;
  roomNumber: string;
}

export interface SubjectRecord {
  id: string;
  subjectCode: string;
  subjectName: string;
  department: string;
  theoryMaxMarks: number;
  practicalMaxMarks: number;
  passingPercent: number;
}

export interface HouseRecord {
  id: string;
  houseName: string;
  colorName: string;
  colorHex: string;
  motto: string;
  houseMaster: string;
  studentCount: number;
  championshipPoints: number;
}

export interface RoomRecord {
  id: string;
  roomNumber: string;
  roomType: 'Classroom' | 'Science Lab' | 'Computer Lab' | 'Auditorium' | 'Library';
  buildingWing: string;
  seatingCapacity: number;
  hasSmartBoard: boolean;
}

interface UnifiedAcademicSetupHubProps {
  initialTab?: AcademicSetupTabId;
}

export function UnifiedAcademicSetupHub({ initialTab = 'classes' }: UnifiedAcademicSetupHubProps) {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [modalKind, setModalKind] = useState<'class' | 'subject' | 'room' | null>(null);
  useEscapeKey(Boolean(modalKind), () => setModalKind(null));
  const [newClassName, setNewClassName] = useState('Class 9');
  const [newSectionName, setNewSectionName] = useState('Section B');
  const [newCapacity, setNewCapacity] = useState('40');
  const [newClassTeacher, setNewClassTeacher] = useState('Mrs. Priya Menon (TGT English)');
  const [newClassRoom, setNewClassRoom] = useState('Room 104');
  const [newSubjectCode, setNewSubjectCode] = useState('044');
  const [newSubjectName, setNewSubjectName] = useState('Biology Core');
  const [newSubjectDept, setNewSubjectDept] = useState('Science');
  const [newTheoryMax, setNewTheoryMax] = useState('70');
  const [newPracticalMax, setNewPracticalMax] = useState('30');
  const [newRoomNum, setNewRoomNum] = useState('Bio Lab 1');
  const [newRoomType, setNewRoomType] = useState<RoomRecord['roomType']>('Science Lab');
  const [newRoomWing, setNewRoomWing] = useState('Science Complex');
  const [newRoomCap, setNewRoomCap] = useState('35');
  const [newRoomSmart, setNewRoomSmart] = useState(true);
  const seqRef = useRef(100);

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    seqRef.current += 1;
    const record: ClassSectionRecord = {
      id: `cs-${seqRef.current}`,
      className: newClassName.trim(),
      sectionName: newSectionName.trim(),
      capacity: Math.max(10, Number(newCapacity) || 40),
      enrolled: 0,
      classTeacher: newClassTeacher.trim(),
      roomNumber: newClassRoom.trim(),
    };
    setClassSections((prev) => [record, ...prev]);
    setModalKind(null);
    toast.success(`Added ${record.className} — ${record.sectionName}`);
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    seqRef.current += 1;
    const record: SubjectRecord = {
      id: `sub-${seqRef.current}`,
      subjectCode: newSubjectCode.trim(),
      subjectName: newSubjectName.trim(),
      department: newSubjectDept.trim(),
      theoryMaxMarks: Number(newTheoryMax) || 80,
      practicalMaxMarks: Number(newPracticalMax) || 20,
      passingPercent: 33,
    };
    setSubjects((prev) => [record, ...prev]);
    setModalKind(null);
    toast.success(`Added CBSE subject #${record.subjectCode} ${record.subjectName}`);
  };

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    seqRef.current += 1;
    const record: RoomRecord = {
      id: `r-${seqRef.current}`,
      roomNumber: newRoomNum.trim(),
      roomType: newRoomType,
      buildingWing: newRoomWing.trim(),
      seatingCapacity: Math.max(10, Number(newRoomCap) || 40),
      hasSmartBoard: newRoomSmart,
    };
    setRooms((prev) => [record, ...prev]);
    setModalKind(null);
    toast.success(`Registered classroom facility "${record.roomNumber}"`);
  };

  // 1. Classes & Sections
  const [classSections, setClassSections] = useState<ClassSectionRecord[]>([
    {
      id: 'cs-1',
      className: 'Class 10',
      sectionName: 'Section A',
      capacity: 40,
      enrolled: 38,
      classTeacher: 'Mrs. Sunita Deshmukh (PGT Mathematics)',
      roomNumber: 'Room 204',
    },
    {
      id: 'cs-2',
      className: 'Class 10',
      sectionName: 'Section B',
      capacity: 40,
      enrolled: 39,
      classTeacher: 'Sunita Rao (TGT Math)',
      roomNumber: 'Room 202',
    },
    {
      id: 'cs-3',
      className: 'Class 9',
      sectionName: 'Section A',
      capacity: 40,
      enrolled: 40,
      classTeacher: 'Vikramaditya Singh (PGT History)',
      roomNumber: 'Room 101',
    },
    {
      id: 'cs-4',
      className: 'Class 11',
      sectionName: 'Science',
      capacity: 45,
      enrolled: 42,
      classTeacher: 'Dr. Debashis Mukherjee (PGT Chemistry)',
      roomNumber: 'Room 301',
    },
    {
      id: 'cs-5',
      className: 'Class 12',
      sectionName: 'Commerce',
      capacity: 45,
      enrolled: 36,
      classTeacher: 'Ananya Sen (PGT Economics)',
      roomNumber: 'Room 302',
    },
  ]);

  // 2. Subjects Master
  const [subjects, setSubjects] = useState<SubjectRecord[]>([
    {
      id: 'sub-1',
      subjectCode: '041',
      subjectName: 'Mathematics Standard',
      department: 'Mathematics',
      theoryMaxMarks: 80,
      practicalMaxMarks: 20,
      passingPercent: 33,
    },
    {
      id: 'sub-2',
      subjectCode: '086',
      subjectName: 'Science & Lab Practices',
      department: 'Science',
      theoryMaxMarks: 80,
      practicalMaxMarks: 20,
      passingPercent: 33,
    },
    {
      id: 'sub-3',
      subjectCode: '087',
      subjectName: 'Social Science',
      department: 'Humanities',
      theoryMaxMarks: 80,
      practicalMaxMarks: 20,
      passingPercent: 33,
    },
    {
      id: 'sub-4',
      subjectCode: '101',
      subjectName: 'English Communicative',
      department: 'Languages',
      theoryMaxMarks: 80,
      practicalMaxMarks: 20,
      passingPercent: 33,
    },
    {
      id: 'sub-5',
      subjectCode: '402',
      subjectName: 'Information Technology',
      department: 'Computer Science',
      theoryMaxMarks: 50,
      practicalMaxMarks: 50,
      passingPercent: 33,
    },
  ]);

  // 3. Houses Master
  const [houses] = useState<HouseRecord[]>([
    {
      id: 'h-1',
      houseName: 'Shivaji House',
      colorName: 'Royal Red',
      colorHex: '#dc2626',
      motto: 'Courage & Valor in Service',
      houseMaster: 'Balwant Singh (PE Director)',
      studentCount: 312,
      championshipPoints: 480,
    },
    {
      id: 'h-2',
      houseName: 'Tagore House',
      colorName: 'Ocean Blue',
      colorHex: '#2563eb',
      motto: 'Where the Mind is Without Fear',
      houseMaster: 'Mrs. Rekha Pathak',
      studentCount: 308,
      championshipPoints: 510,
    },
    {
      id: 'h-3',
      houseName: 'Ashoka House',
      colorName: 'Emerald Green',
      colorHex: '#059669',
      motto: 'Triumph Through Righteous Action',
      houseMaster: 'Er. Sandeep Mittal',
      studentCount: 315,
      championshipPoints: 445,
    },
    {
      id: 'h-4',
      houseName: 'Raman House',
      colorName: 'Golden Yellow',
      colorHex: '#d97706',
      motto: 'Quest for Truth & Innovation',
      houseMaster: 'Dr. Ramesh Sharma',
      studentCount: 305,
      championshipPoints: 495,
    },
  ]);

  // 4. Rooms Master
  const [rooms, setRooms] = useState<RoomRecord[]>([
    {
      id: 'r-1',
      roomNumber: 'Room 201',
      roomType: 'Classroom',
      buildingWing: 'North Academic Wing',
      seatingCapacity: 45,
      hasSmartBoard: true,
    },
    {
      id: 'r-2',
      roomNumber: 'Room 202',
      roomType: 'Classroom',
      buildingWing: 'North Academic Wing',
      seatingCapacity: 45,
      hasSmartBoard: true,
    },
    {
      id: 'r-3',
      roomNumber: 'Science Lab 2',
      roomType: 'Science Lab',
      buildingWing: 'Science Complex',
      seatingCapacity: 35,
      hasSmartBoard: true,
    },
    {
      id: 'r-4',
      roomNumber: 'Auditorium Hall',
      roomType: 'Auditorium',
      buildingWing: 'Cultural Block',
      seatingCapacity: 600,
      hasSmartBoard: true,
    },
  ]);

  const tabs: SubTabItem[] = [
    {
      id: 'classes',
      label: 'Classes & Section Capacities',
      icon: GraduationCap,
      badge: `${classSections.length} Sections`,
    },
    {
      id: 'subjects',
      label: 'Curriculum & Subject Codes',
      icon: BookOpen,
      badge: 'CBSE Codes',
    },
    {
      id: 'houses',
      label: 'Institutional House System',
      icon: Trophy,
      badge: '4 Houses',
    },
    {
      id: 'rooms',
      label: 'Rooms & Infrastructure',
      icon: DoorOpen,
      badge: 'Smart Class',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Layers className="h-6 w-6 text-blue-600" />
              Academic Setup, Class Architecture &amp; Master Catalogs
            </h1>
            <Badge variant="indigo" className="text-[11px] font-semibold py-0.5">
              Institutional Master Data
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl">
            Configure permanent academic building blocks: class grades, section capacity quotas, assigned class teachers,
            CBSE subject syllabus allocations, institutional house system leadership, and classroom infrastructure.
          </p>
        </div>
      </div>

      {/* Unified Tab Strip */}
      <SubTabBar
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="pills"
        className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm"
      />

      {/* Tab 1: Classes & Sections */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <DataTable
            data={classSections}
            columns={[
              {
                key: 'className',
                header: 'Standard & Section',
                sortable: true,
                render: (row) => (
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">{row.className} — {row.sectionName}</span>
                    <span className="text-[10px] text-slate-500 font-mono">Location: {row.roomNumber}</span>
                  </div>
                ),
              },
              {
                key: 'classTeacher',
                header: 'Class Teacher',
                sortable: true,
                render: (row) => <span className="text-xs font-medium text-slate-800">{row.classTeacher}</span>,
              },
              {
                key: 'capacity',
                header: 'Enrolled / Quota',
                render: (row) => (
                  <div className="w-32 space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-600 font-mono">
                      <span>{row.enrolled} / {row.capacity}</span>
                      <span className="font-bold">{Math.round((row.enrolled / row.capacity) * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-blue-600 h-full rounded-full"
                        style={{ width: `${(row.enrolled / row.capacity) * 100}%` }}
                      />
                    </div>
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Seat Status',
                align: 'center',
                render: (row) =>
                  row.enrolled >= row.capacity ? (
                    <Badge variant="warning" className="text-[10px]">At Capacity</Badge>
                  ) : (
                    <Badge variant="success" className="text-[10px]">{row.capacity - row.enrolled} Seats Open</Badge>
                  ),
              },
            ]}
            rowKey="id"
            exportCsvFilename="class_section_masters"
            toolbarActions={
              <Button
                size="sm"
                onClick={() => setModalKind('class')}
                className="h-9 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Add Class Section
              </Button>
            }
          />
        </div>
      )}

      {/* Tab 2: Curriculum Subjects */}
      {activeTab === 'subjects' && (
        <div className="space-y-4">
          <DataTable
            data={subjects}
            columns={[
              {
                key: 'subjectCode',
                header: 'CBSE Code',
                sortable: true,
                render: (row) => <span className="font-mono font-bold text-xs text-blue-600">#{row.subjectCode}</span>,
              },
              {
                key: 'subjectName',
                header: 'Subject Title',
                sortable: true,
                render: (row) => (
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">{row.subjectName}</span>
                    <span className="text-[10px] text-slate-500">{row.department}</span>
                  </div>
                ),
              },
              {
                key: 'theoryMaxMarks',
                header: 'Theory / Practical',
                render: (row) => (
                  <span className="font-mono text-xs text-slate-700">
                    Theory: {row.theoryMaxMarks} &bull; Practical: {row.practicalMaxMarks}
                  </span>
                ),
              },
              {
                key: 'passingPercent',
                header: 'Passing Threshold',
                align: 'center',
                render: (row) => <Badge variant="outline" className="font-mono text-xs">{row.passingPercent}%</Badge>,
              },
            ]}
            rowKey="id"
            exportCsvFilename="curriculum_subjects_master"
            toolbarActions={
              <Button
                size="sm"
                onClick={() => setModalKind('subject')}
                className="h-9 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Add Subject Code
              </Button>
            }
          />
        </div>
      )}

      {/* Tab 3: Institutional Houses */}
      {activeTab === 'houses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {houses.map((house) => (
            <Card key={house.id} className="border-slate-200 shadow-xs">
              <CardHeader className="pb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3.5 w-3.5 rounded-full ring-2 ring-slate-100"
                    style={{ backgroundColor: house.colorHex }}
                  />
                  <CardTitle className="text-sm font-bold text-slate-900">
                    {house.houseName}
                  </CardTitle>
                </div>
                <Badge variant="indigo" className="text-xs font-mono font-bold">
                  {house.championshipPoints} Pts
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 pt-2 text-xs">
                <p className="text-slate-500 italic">&ldquo;{house.motto}&rdquo;</p>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
                  <div><strong>House Master:</strong> {house.houseMaster}</div>
                  <div><strong>Total Students Assigned:</strong> {house.studentCount}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Tab 4: Rooms Master */}
      {activeTab === 'rooms' && (
        <div className="space-y-4">
          <DataTable
            data={rooms}
            columns={[
              {
                key: 'roomNumber',
                header: 'Room # / Facility',
                sortable: true,
                render: (row) => <span className="font-bold text-slate-900 text-xs">{row.roomNumber}</span>,
              },
              {
                key: 'roomType',
                header: 'Room Classification',
                render: (row) => <Badge variant="secondary" className="text-[10px]">{row.roomType}</Badge>,
              },
              { key: 'buildingWing', header: 'Location / Wing', render: (row) => <span className="text-xs text-slate-600">{row.buildingWing}</span> },
              {
                key: 'seatingCapacity',
                header: 'Capacity',
                align: 'center',
                render: (row) => <span className="font-mono text-xs font-bold text-slate-800">{row.seatingCapacity} seats</span>,
              },
              {
                key: 'hasSmartBoard',
                header: 'Smart Class Tech',
                align: 'center',
                render: (row) =>
                  row.hasSmartBoard ? (
                    <Badge variant="success" className="text-[10px] gap-1">
                      <Sparkles className="h-3 w-3" /> Interactive Board
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px]">Standard Board</Badge>
                  ),
              },
            ]}
            rowKey="id"
            exportCsvFilename="campus_rooms_master"
            toolbarActions={
              <Button
                size="sm"
                onClick={() => setModalKind('room')}
                className="h-9 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Register Room / Lab
              </Button>
            }
          />
        </div>
      )}

      {modalKind && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">
                {modalKind === 'class'
                  ? 'Add New Class & Section'
                  : modalKind === 'subject'
                  ? 'Add CBSE Curriculum Subject'
                  : 'Register Classroom / Lab Facility'}
              </h3>
              <button
                type="button"
                aria-label="Close academic setup dialog"
                onClick={() => setModalKind(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalKind === 'class' && (
              <form onSubmit={handleAddClass} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Class Grade *</label>
                    <Input value={newClassName} onChange={(e) => setNewClassName(e.target.value)} required className="text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Section *</label>
                    <Input value={newSectionName} onChange={(e) => setNewSectionName(e.target.value)} required className="text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Capacity</label>
                    <Input type="number" value={newCapacity} onChange={(e) => setNewCapacity(e.target.value)} className="text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Room #</label>
                    <Input value={newClassRoom} onChange={(e) => setNewClassRoom(e.target.value)} className="text-xs" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Assigned Class Teacher *</label>
                  <Input value={newClassTeacher} onChange={(e) => setNewClassTeacher(e.target.value)} required className="text-xs" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setModalKind(null)}>Cancel</Button>
                  <Button type="submit" size="sm" className="bg-blue-600 text-white">Save Section</Button>
                </div>
              </form>
            )}

            {modalKind === 'subject' && (
              <form onSubmit={handleAddSubject} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">CBSE Code *</label>
                    <Input value={newSubjectCode} onChange={(e) => setNewSubjectCode(e.target.value)} required className="text-xs font-mono" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Department</label>
                    <Input value={newSubjectDept} onChange={(e) => setNewSubjectDept(e.target.value)} className="text-xs" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Subject Title *</label>
                  <Input value={newSubjectName} onChange={(e) => setNewSubjectName(e.target.value)} required className="text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Theory Max</label>
                    <Input type="number" value={newTheoryMax} onChange={(e) => setNewTheoryMax(e.target.value)} className="text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Practical Max</label>
                    <Input type="number" value={newPracticalMax} onChange={(e) => setNewPracticalMax(e.target.value)} className="text-xs" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setModalKind(null)}>Cancel</Button>
                  <Button type="submit" size="sm" className="bg-blue-600 text-white">Save Subject</Button>
                </div>
              </form>
            )}

            {modalKind === 'room' && (
              <form onSubmit={handleAddRoom} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Room Name / # *</label>
                    <Input value={newRoomNum} onChange={(e) => setNewRoomNum(e.target.value)} required className="text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Classification</label>
                    <select
                      value={newRoomType}
                      onChange={(e) => setNewRoomType(e.target.value as RoomRecord['roomType'])}
                      className="w-full h-9 rounded-lg border border-slate-200 px-2 text-xs bg-white"
                    >
                      <option value="Classroom">Classroom</option>
                      <option value="Science Lab">Science Lab</option>
                      <option value="Computer Lab">Computer Lab</option>
                      <option value="Auditorium">Auditorium</option>
                      <option value="Library">Library</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Wing / Building</label>
                    <Input value={newRoomWing} onChange={(e) => setNewRoomWing(e.target.value)} className="text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Seating Capacity</label>
                    <Input type="number" value={newRoomCap} onChange={(e) => setNewRoomCap(e.target.value)} className="text-xs" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRoomSmart}
                    onChange={(e) => setNewRoomSmart(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Equipped with Interactive Smart Board
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setModalKind(null)}>Cancel</Button>
                  <Button type="submit" size="sm" className="bg-blue-600 text-white">Register Room</Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
