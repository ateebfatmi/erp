import { NextRequest, NextResponse } from 'next/server';
import { generateTransferCertificatePdf } from '@/modules/documents/pdf-generator';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';

function deterministicTcSerial(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 37 + seed.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const enrollments = await repository.getEnrollments(MOCK_TENANT.id);
  const enr = enrollments.find((e) => e.id === id || e.student_id === id) || enrollments[0];

  const [feeAllocations, marks] = await Promise.all([
    enr ? repository.getFeeAllocations(MOCK_TENANT.id, enr.id) : Promise.resolve([]),
    enr ? repository.getExamMarksByEnrollment(MOCK_TENANT.id, enr.id) : Promise.resolve([]),
  ]);

  const pendingDues = feeAllocations.reduce(
    (sum, a) => sum + Math.max(0, a.due_amount - a.discount_amount - a.paid_amount),
    0
  );
  const duesText =
    pendingDues === 0
      ? 'November 2026 (All Dues Cleared)'
      : `Partial Clearance (₹${pendingDues.toLocaleString('en-IN')} Outstanding)`;

  const subjectsText =
    marks.length > 0
      ? marks.map((m) => m.subject_name).join(', ')
      : 'English, Mathematics, Science, Social Science, Hindi';

  const admissionNo = enr?.student?.admission_number || 'DPGA/2021/1042';
  const studentName = enr?.student?.full_name || 'Aarav Mehta';
  const surname = studentName.split(' ').slice(1).join(' ') || 'Mehta';

  const pdfBytes = await generateTransferCertificatePdf({
    schoolName: MOCK_TENANT.name,
    schoolAddress: `${MOCK_TENANT.address}, ${MOCK_TENANT.city} - 110070`,
    affiliationNumber: MOCK_TENANT.affiliation_number || '2130894',
    schoolCode: '20194',
    tcNumber: `TC/2026/${deterministicTcSerial(admissionNo)}`,
    issueDate: new Date().toLocaleDateString('en-IN'),
    studentName,
    fatherName: `Mr. Rajesh ${surname}`,
    motherName: `Mrs. Sunita ${surname}`,
    nationality: 'Indian',
    admissionNumber: admissionNo,
    dateOfBirth: enr?.student?.dob || '14-04-2010',
    dateOfAdmission: '05-04-2021',
    lastClassStudied: `${enr?.class_name || 'Class 10'} (${enr?.section_name || 'A'})`,
    schoolBoardExamLastTaken: 'CBSE Periodic & Term Evaluation (Cleared)',
    whetherFailed: 'No',
    subjectsStudied: subjectsText,
    qualifiedForPromotion: 'Yes, Eligible for Promotion to Next Higher Grade',
    monthUpToWhichDuesPaid: duesText,
    totalWorkingDays: 218,
    daysPresent: 204,
    generalConduct: 'Exemplary / Very Good',
    reasonForLeaving: 'Parent Relocation / Transfer',
    anyOtherRemarks: `Permanent Roll #${enr?.roll_number || 1} — Verified by Registrar`,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="tc_${admissionNo.replace(/\//g, '_')}.pdf"`,
    },
  });
}
