import { repository } from '@/lib/database/repository';
import type { Employee } from '@/lib/database/types';

/**
 * Resolves the primary faculty profile for Teacher Portal workspaces.
 */
export async function resolveActiveFaculty(tenantId: string): Promise<Employee | undefined> {
  const employees = await repository.getEmployees(tenantId);
  return employees.find((e) => e.id === 'emp-002') || employees[0];
}
