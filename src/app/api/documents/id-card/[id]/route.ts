import { NextRequest, NextResponse } from 'next/server';
import { generateStudentIdCardPdf } from '@/modules/documents/pdf-generator';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const enrollments = await repository.getEnrollments(MOCK_TENANT.id);
  const enr = enrollments.find((e) => e.id === id || e.student_id === id) || enrollments[0];

  const studentName = enr?.student?.full_name || 'Aarav Mehta';
  const surname = studentName.split(' ').slice(1).join(' ') || 'Mehta';
  const admissionNo = enr?.student?.admission_number || 'DPGA/2021/1042';

  const pdfBytes = await generateStudentIdCardPdf({
    schoolName: MOCK_TENANT.name,
    schoolAddress: `${MOCK_TENANT.address}, ${MOCK_TENANT.city}`,
    affiliationNumber: MOCK_TENANT.affiliation_number || 'CBSE/AFF/2130894',
    academicSession: '2026-2027',
    studentName,
    admissionNumber: admissionNo,
    className: enr?.class_name || 'Class 10',
    sectionName: enr?.section_name || 'A',
    rollNumber: enr?.roll_number || 1,
    dob: enr?.student?.dob || '2010-04-14',
    bloodGroup: enr?.student?.blood_group || 'B+',
    emergencyContact: '+91 98101 23456',
    guardianName: `Mr. Rajesh ${surname}`,
    address: 'Vasant Kunj, New Delhi - 110070',
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="id_card_${admissionNo.replace(/\//g, '_')}.pdf"`,
    },
  });
}
