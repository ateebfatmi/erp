import { NextRequest, NextResponse } from 'next/server';
import { generateExcelWorkbookBuffer, ImportDomain } from '@/modules/imports/excel-importer';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const domain = (searchParams.get('domain') || 'students') as ImportDomain;

  try {
    const buffer = await generateExcelWorkbookBuffer(domain);

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="vidyaos_${domain}_import_template.xlsx"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to generate Excel template', details: error.message },
      { status: 500 }
    );
  }
}
