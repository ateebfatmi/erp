import { NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/permissions/evaluator';
import { repository } from '@/lib/database/repository';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { generateUdiseCensusMetrics, serializeUdiseToCsv } from '@/modules/reports/udise-generator';

export async function GET() {
  const authRes = await authorizeApiRequest('students:export');
  if (authRes.errorResponse) return authRes.errorResponse;

  const tenant = (await repository.getTenantBySlug(authRes.auth.tenantId)) || MOCK_TENANT;
  const enrollments = await repository.getEnrollments(authRes.auth.tenantId);
  const employees = await repository.getEmployees(authRes.auth.tenantId);

  const metrics = generateUdiseCensusMetrics(tenant, enrollments, employees);
  const csvContent = serializeUdiseToCsv(metrics);

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="udise_census_${metrics.academicYear.replace('-', '_')}.csv"`,
    },
  });
}
