import { NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { generateSampleStudentCsv } from '@/modules/imports/importer';

export async function GET() {
  const authRes = await authorizeApiRequest('students:create');
  if (authRes.errorResponse) return authRes.errorResponse;
  const csv = generateSampleStudentCsv();

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="students_import_template.csv"',
    },
  });
}
