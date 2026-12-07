import { repository } from '@/lib/database/repository';
import type { StudentEnrollment } from '@/lib/database/types';

/**
 * Resolves a student enrollment by enrollment id, student id, or URL-encoded admission number.
 */
export async function resolveEnrollmentByIdentifier(
  tenantId: string,
  rawId: string
): Promise<{
  decodedId: string;
  enrollments: StudentEnrollment[];
  match: StudentEnrollment | undefined;
}> {
  let decodedId = rawId;
  try {
    decodedId = decodeURIComponent(rawId);
  } catch {
    // Keep original identifier if URI component is malformed
  }

  const norm = decodedId.trim().toLowerCase();
  const enrollments = await repository.getEnrollments(tenantId);
  const exact = enrollments.find(
    (e) =>
      e.id === decodedId ||
      e.student_id === decodedId ||
      (e.student?.admission_number &&
        e.student.admission_number.toLowerCase() === norm)
  );

  return {
    decodedId,
    enrollments,
    match: exact || enrollments[0],
  };
}
