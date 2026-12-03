import { describe, it, expect } from 'vitest';
import {
  buildReportDataset,
  generateReportExcelBuffer,
  generateReportPdfBuffer,
  ReportSourceData,
} from '@/modules/reports/standard-reports';
import {
  MOCK_ATTENDANCE,
  MOCK_EMPLOYEES,
  MOCK_ENROLLMENTS,
  MOCK_FEE_TRANSACTIONS,
  MOCK_LIBRARY_BOOKS,
  MOCK_TENANT,
} from '@/lib/database/mock-data';

const SAMPLE_SOURCE: ReportSourceData = {
  schoolName: MOCK_TENANT.name,
  enrollments: MOCK_ENROLLMENTS,
  employees: MOCK_EMPLOYEES,
  transactions: MOCK_FEE_TRANSACTIONS,
  attendance: MOCK_ATTENDANCE,
  libraryBooks: MOCK_LIBRARY_BOOKS,
};

describe('Standard Institutional Reports Exporter', () => {
  it('builds structured datasets for all 4 report categories', () => {
    const feeReport = buildReportDataset('fee-collection', SAMPLE_SOURCE);
    expect(feeReport.headers).toContain('Receipt No');
    expect(feeReport.rows.length).toBe(MOCK_FEE_TRANSACTIONS.length);

    const attReport = buildReportDataset('attendance-summary', SAMPLE_SOURCE);
    expect(attReport.headers).toContain('CBSE Status');
    expect(attReport.rows.length).toBe(MOCK_ENROLLMENTS.length);

    const payReport = buildReportDataset('payroll-summary', SAMPLE_SOURCE);
    expect(payReport.headers).toContain('Net Pay (INR)');
    expect(payReport.rows.length).toBe(MOCK_EMPLOYEES.length);

    const libReport = buildReportDataset('library-circulation', SAMPLE_SOURCE);
    expect(libReport.headers).toContain('ISBN');
    expect(libReport.rows.length).toBe(MOCK_LIBRARY_BOOKS.length);

    const rosterReport = buildReportDataset('student-roster', SAMPLE_SOURCE);
    expect(rosterReport.headers).toContain('Admission No');
    expect(rosterReport.headers).toContain('Blood Group');
    expect(rosterReport.rows.length).toBe(MOCK_ENROLLMENTS.length);
  });

  it('generates valid non-empty Excel (.xlsx) workbook buffer', async () => {
    const dataset = buildReportDataset('payroll-summary', SAMPLE_SOURCE);
    const buffer = await generateReportExcelBuffer(dataset);
    expect(buffer).toBeDefined();
    expect(buffer.length).toBeGreaterThan(1500);
  });

  it('generates valid A4 landscape PDF document bytes starting with %PDF-', async () => {
    const dataset = buildReportDataset('fee-collection', SAMPLE_SOURCE);
    const pdfBytes = await generateReportPdfBuffer(dataset);
    expect(pdfBytes.length).toBeGreaterThan(800);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
    expect(header).toBe('%PDF-');
  });
});
