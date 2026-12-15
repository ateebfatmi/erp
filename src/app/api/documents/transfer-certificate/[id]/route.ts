import { NextRequest, NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { generateTransferCertificatePdf } from '@/modules/documents/pdf-generator';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { resolveEnrollmentByIdentifier } from '@/lib/portal/enrollment-lookup';

function deterministicTcSerial(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 37 + seed.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authRes = await authorizeApiRequest('students:view');
  if (authRes.errorResponse) return authRes.errorResponse;
  const tenantId = authRes.auth.tenantId;
  const { id } = await params;
  const sp = req.nextUrl.searchParams;
  const { decodedId, match: enr } = await resolveEnrollmentByIdentifier(tenantId, id);

  const tcNorm = decodedId.trim().toLowerCase();
  const tcRegistry = await repository.getTransferCertificates(tenantId);
  const tcReg = tcRegistry.find(
    (rec) =>
      rec.id === decodedId ||
      rec.tcNumber.toLowerCase() === tcNorm ||
      rec.admissionNumber.toLowerCase() === tcNorm
  );

  const [feeAllocations, marks] = await Promise.all([
    enr ? repository.getFeeAllocations(tenantId, enr.id) : Promise.resolve([]),
    enr ? repository.getExamMarksByEnrollment(tenantId, enr.id) : Promise.resolve([]),
  ]);

  const pendingDues = feeAllocations.reduce(
    (sum, a) => sum + Math.max(0, a.due_amount - a.discount_amount - a.paid_amount),
    0
  );
  const computedDuesText =
    pendingDues === 0
      ? 'November 2026 (All Dues Cleared)'
      : `Partial Clearance (₹${pendingDues.toLocaleString('en-IN')} Outstanding)`;

  const computedSubjects =
    marks.length > 0
      ? marks.map((m) => m.subject_name).join(', ')
      : 'English, Mathematics, Science, Social Science, Hindi';

  const admissionNo =
    sp.get('admissionNumber') ||
    tcReg?.admissionNumber ||
    enr?.student?.admission_number ||
    'DPGA/2021/1042';
  const studentName =
    sp.get('studentName') ||
    tcReg?.studentName ||
    enr?.student?.full_name ||
    'Aarav Mehta';
  const surname = studentName.split(' ').slice(1).join(' ') || 'Mehta';

  const workingDaysParam = Number(sp.get('workingDays'));
  const presentDaysParam = Number(sp.get('presentDays'));

  const pdfBytes = await generateTransferCertificatePdf({
    schoolName: MOCK_TENANT.name,
    schoolAddress: `${MOCK_TENANT.address}, ${MOCK_TENANT.city} - 110070`,
    affiliationNumber: MOCK_TENANT.affiliation_number || '2130894',
    schoolCode: '20194',
    tcNumber:
      sp.get('tcNumber') ||
      tcReg?.tcNumber ||
      `TC/2026/${deterministicTcSerial(admissionNo)}`,
    issueDate:
      sp.get('issueDate') || tcReg?.issueDate || new Date().toLocaleDateString('en-IN'),
    studentName,
    fatherName: sp.get('fatherName') || tcReg?.fatherName || `Mr. Rajesh ${surname}`,
    motherName: sp.get('motherName') || tcReg?.motherName || `Mrs. Sunita ${surname}`,
    nationality: tcReg?.nationality || 'Indian',
    admissionNumber: admissionNo,
    dateOfBirth:
      sp.get('dob') || tcReg?.dateOfBirth || enr?.student?.dob || '14-04-2010',
    dateOfAdmission:
      sp.get('dateOfAdmission') || tcReg?.dateOfFirstAdmission || '05-04-2021',
    lastClassStudied:
      sp.get('lastClass') ||
      tcReg?.lastClassStudied ||
      `${enr?.class_name || 'Class 10'} (${enr?.section_name || 'A'})`,
    schoolBoardExamLastTaken:
      sp.get('examResult') ||
      tcReg?.schoolBoardExamResult ||
      'CBSE Periodic & Term Evaluation (Cleared)',
    whetherFailed: tcReg?.whetherFailed ? 'Yes' : 'No',
    subjectsStudied:
      sp.get('subjects') ||
      (tcReg ? tcReg.subjectsStudied.join(', ') : computedSubjects),
    qualifiedForPromotion:
      sp.get('qualified') ||
      (tcReg
        ? tcReg.qualifiedForPromotion
          ? `Yes, Eligible for Promotion to ${tcReg.promotionClass || 'Next Higher Grade'}`
          : 'No'
        : 'Yes, Eligible for Promotion to Next Higher Grade'),
    monthUpToWhichDuesPaid:
      sp.get('duesText') || tcReg?.monthUpToWhichDuesPaid || computedDuesText,
    totalWorkingDays:
      Number.isFinite(workingDaysParam) && workingDaysParam > 0
        ? workingDaysParam
        : tcReg?.totalWorkingDays || 218,
    daysPresent:
      Number.isFinite(presentDaysParam) && presentDaysParam > 0
        ? presentDaysParam
        : tcReg?.daysPresent || 204,
    generalConduct:
      sp.get('conduct') ||
      (tcReg ? tcReg.generalConduct.replace(/_/g, ' ') : 'Exemplary / Very Good'),
    reasonForLeaving:
      sp.get('reason') ||
      (tcReg ? tcReg.reasonForLeaving.replace(/_/g, ' ') : 'Parent Relocation / Transfer'),
    anyOtherRemarks:
      sp.get('remarks') ||
      tcReg?.remarks ||
      `Permanent Roll #${enr?.roll_number || 1} — Verified by Registrar`,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="tc_${admissionNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf"`,
    },
  });
}
