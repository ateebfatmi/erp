import { NextRequest, NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { generateExcelWorkbookBuffer, ImportDomain } from '@/modules/imports/excel-importer';

const VALID_DOMAINS: readonly ImportDomain[] = ['students', 'staff', 'fees'];

export async function GET(request: NextRequest) {
  const authRes = await authorizeApiRequest('students:create');
  if (authRes.errorResponse) return authRes.errorResponse;
  const { searchParams } = new URL(request.url);
  const rawDomain = searchParams.get('domain') || 'students';
  const domain: ImportDomain = VALID_DOMAINS.includes(rawDomain as ImportDomain)
    ? (rawDomain as ImportDomain)
    : 'students';

  try {
    const buffer = await generateExcelWorkbookBuffer(domain);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="vidyaos_${domain}_import_template.xlsx"`,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to generate Excel template', details: message },
      { status: 500 }
    );
  }
}
