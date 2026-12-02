import { repository } from '@/lib/database/repository';
import type { StudentEnrollment } from '@/lib/database/types';

export interface ChildOption {
  enrollmentId: string;
  label: string;
}

export interface ParentChildContext {
  enrollments: StudentEnrollment[];
  child?: StudentEnrollment;
  childrenOptions: ChildOption[];
  childName: string;
  admissionNumber: string;
  classLabel: string;
  compactClassLabel: string;
  numericGrade: number;
}

/**
 * Parses numeric CBSE class grade from labels like "Class 10" or "Grade 8".
 */
export function parseNumericGrade(className?: string): number {
  if (!className) return 10;
  const match = className.match(/\d+/);
  if (!match) return 10;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 12 ? parsed : 10;
}

/**
 * Appends ?childId=<id> to parent portal links so ward context persists across subpages.
 */
export function withChildId(path: string, childId?: string): string {
  if (!childId) return path;
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}childId=${encodeURIComponent(childId)}`;
}

/**
 * Resolves the active child enrollment for Parent Portal server pages.
 */
export async function resolveParentChildContext(
  tenantId: string,
  childId?: string
): Promise<ParentChildContext> {
  const enrollments = await repository.getEnrollments(tenantId);
  const child =
    (childId ? enrollments.find((e) => e.id === childId) : undefined) || enrollments[0];

  const childrenOptions: ChildOption[] = enrollments.slice(0, 6).map((e) => ({
    enrollmentId: e.id,
    label: `${e.student?.full_name || 'Ward'} (${e.class_name || 'Class'} ${e.section_name || ''})`,
  }));

  const childName = child?.student?.full_name || 'Aarav Mehta';
  const admissionNumber = child?.student?.admission_number || 'ADM-2024-001';
  const className = child?.class_name || 'Class 10';
  const sectionName = child?.section_name || 'A';

  return {
    enrollments,
    child,
    childrenOptions,
    childName,
    admissionNumber,
    classLabel: `${className} - Section ${sectionName}`,
    compactClassLabel: `${className}${sectionName}`,
    numericGrade: parseNumericGrade(className),
  };
}
