import { NextRequest, NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { generateMeritCertificatePdf } from '@/modules/documents/pdf-generator';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { resolveEnrollmentByIdentifier } from '@/lib/portal/enrollment-lookup';

function deterministicSerialSuffix(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authRes = await authorizeApiRequest('students:view');
  if (authRes.errorResponse) return authRes.errorResponse;
  const { id } = await params;
  const searchParams = req.nextUrl.searchParams;
  const { match: enr } = await resolveEnrollmentByIdentifier(authRes.auth.tenantId, id);

  const admissionNo = enr?.student?.admission_number || 'DPGA/2021/1042';
  const serial = deterministicSerialSuffix(`${admissionNo}-${id}`);
  const title =
    searchParams.get('title') || 'Certificate of Merit & Academic Excellence';
  const awardReason =
    searchParams.get('reason') ||
    `For Exemplary Academic Distinction in ${enr?.class_name || 'Class 10'} ${enr?.section_name || 'A'} (Session 2026–27)`;
  const achievementCategory =
    searchParams.get('category') || 'Senior Secondary Academic Distinction';

  const pdfBytes = await generateMeritCertificatePdf({
    schoolName: MOCK_TENANT.name,
    schoolAddress: `${MOCK_TENANT.address}, ${MOCK_TENANT.city}`,
    affiliationNumber: MOCK_TENANT.affiliation_number || 'CBSE/AFF/2130894',
    certificateNumber: `DPGA/MERIT/2026/${serial}`,
    issueDate: new Date().toLocaleDateString('en-IN'),
    studentName: enr?.student?.full_name || 'Aarav Mehta',
    admissionNumber: admissionNo,
    className: enr?.class_name || 'Class 10',
    sectionName: enr?.section_name || 'A',
    title,
    awardReason,
    achievementCategory,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="certificate_${admissionNo.replace(/\//g, '_')}.pdf"`,
    },
  });
}
