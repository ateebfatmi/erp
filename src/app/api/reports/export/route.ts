import { NextRequest, NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import {
  buildReportDataset,
  generateReportExcelBuffer,
  generateReportPdfBuffer,
  ReportFormat,
  StandardReportId,
} from '@/modules/reports/standard-reports';

const VALID_REPORTS: readonly StandardReportId[] = [
  'fee-collection',
  'attendance-summary',
  'payroll-summary',
  'library-circulation',
  'student-roster',
];

const REPORT_ALIASES: Record<string, StandardReportId> = {
  attendance: 'attendance-summary',
  fee_defaulters: 'fee-collection',
  fees: 'fee-collection',
  payroll: 'payroll-summary',
  library: 'library-circulation',
  students: 'student-roster',
  admissions: 'student-roster',
};

export async function GET(request: NextRequest) {
  try {
    const authRes = await authorizeApiRequest('reports:academic');
    if (authRes.errorResponse) return authRes.errorResponse;
    const auth = authRes.auth;
    const { searchParams } = new URL(request.url);
    const rawReport = searchParams.get('report') || searchParams.get('type') || 'fee-collection';
    const rawFormat = searchParams.get('format') || 'xlsx';

    const reportId: StandardReportId = VALID_REPORTS.includes(rawReport as StandardReportId)
      ? (rawReport as StandardReportId)
      : REPORT_ALIASES[rawReport] || 'fee-collection';
    const format: ReportFormat = rawFormat === 'pdf' ? 'pdf' : 'xlsx';

    const tenant = (await repository.getTenantBySlug(auth.tenantId)) || MOCK_TENANT;
    const latestAttendanceDate = await repository.getLatestAttendanceDate(auth.tenantId);
    const [enrollments, employees, transactions, libraryBooks, attendance] = await Promise.all([
      repository.getEnrollments(auth.tenantId),
      repository.getEmployees(auth.tenantId),
      repository.getFeeTransactions(auth.tenantId),
      repository.getLibraryBooks(auth.tenantId),
      repository.getAttendanceByDate(auth.tenantId, latestAttendanceDate),
    ]);

    const dataset = buildReportDataset(reportId, {
      schoolName: tenant.name,
      enrollments,
      employees,
      transactions,
      attendance,
      libraryBooks,
    });

    if (format === 'pdf') {
      const pdfBytes = await generateReportPdfBuffer(dataset);
      return new NextResponse(new Uint8Array(pdfBytes), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="vidyaos_${reportId}.pdf"`,
        },
      });
    }

    const excelBuffer = await generateReportExcelBuffer(dataset);
    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="vidyaos_${reportId}.xlsx"`,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to generate report', details: message },
      { status: 500 }
    );
  }
}
