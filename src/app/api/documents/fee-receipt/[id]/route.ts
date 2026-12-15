import { NextRequest, NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { generateFeeReceiptPdf } from '@/modules/documents/pdf-generator';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { resolveEnrollmentByIdentifier } from '@/lib/portal/enrollment-lookup';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authRes = await authorizeApiRequest('fees:view');
  if (authRes.errorResponse) return authRes.errorResponse;
  const tenantId = authRes.auth.tenantId;

  const { id } = await params;
  let decodedId = id;
  try {
    decodedId = decodeURIComponent(id);
  } catch {
    // Keep raw id
  }

  const [transactions, { match: fallbackEnr, enrollments }] = await Promise.all([
    repository.getFeeTransactions(tenantId),
    resolveEnrollmentByIdentifier(tenantId, decodedId),
  ]);

  const tx =
    transactions.find(
      (t) =>
        t.id === decodedId ||
        t.receipt_number.toLowerCase() === decodedId.toLowerCase() ||
        t.enrollment_id === decodedId
    ) || transactions[0];

  const enr =
    (tx ? enrollments.find((e) => e.id === tx.enrollment_id) : undefined) || fallbackEnr;

  const totalAmount = tx?.total_amount || 19500;
  const feeAllocations = enr
    ? await repository.getFeeAllocations(tenantId, enr.id)
    : [];

  const settledAllocations = feeAllocations.filter((a) => a.paid_amount > 0);
  const receiptItems =
    settledAllocations.length > 0 && settledAllocations.length <= 4
      ? settledAllocations.map((a) => ({
          title: a.title,
          amount: Math.min(totalAmount, a.paid_amount),
        }))
      : [
          { title: 'Academic Tuition Fee', amount: Math.round(totalAmount * 0.75) },
          {
            title: 'Science Lab & Smart Class Facility Charge',
            amount: totalAmount - Math.round(totalAmount * 0.75),
          },
        ];

  const pdfBytes = await generateFeeReceiptPdf({
    schoolName: MOCK_TENANT.name,
    schoolAddress: `${MOCK_TENANT.address}, ${MOCK_TENANT.city}`,
    affiliationNumber: MOCK_TENANT.affiliation_number || 'CBSE/AFF/2130894',
    receiptNumber: tx?.receipt_number || 'REC-2026-10492',
    date: tx?.recorded_at
      ? new Date(tx.recorded_at).toLocaleDateString('en-IN')
      : new Date().toLocaleDateString('en-IN'),
    studentName: tx?.student_name || enr?.student?.full_name || 'Aarav Mehta',
    admissionNumber: tx?.admission_number || enr?.student?.admission_number || 'DPGA/2021/1042',
    className: enr?.class_name || 'Class 10',
    sectionName: enr?.section_name || 'A',
    rollNumber: enr?.roll_number || 1,
    paymentMethod: tx?.payment_method || 'UPI',
    referenceNumber: tx?.reference_number || tx?.razorpay_payment_id || 'UPI/LIVE/29481920',
    items: receiptItems,
    totalAmount,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="receipt_${tx?.receipt_number || '10492'}.pdf"`,
    },
  });
}
