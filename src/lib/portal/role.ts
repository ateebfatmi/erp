export type PortalRole =
  | 'school_admin'
  | 'teacher'
  | 'parent'
  | 'student'
  | 'platform_super_admin';

/**
 * Resolves the active UI portal role from the URL path so Header & Sidebar
 * automatically stay synchronized with Teacher, Parent, Student, and Platform portals.
 */
export function resolvePortalRoleFromPath(
  pathname: string | null | undefined,
  fallbackRole?: string
): string {
  if (pathname?.startsWith('/portal/teacher')) return 'teacher';
  if (pathname?.startsWith('/portal/parent')) return 'parent';
  if (pathname?.startsWith('/portal/student')) return 'student';
  if (pathname?.startsWith('/platform')) return 'platform_super_admin';
  return fallbackRole || 'school_admin';
}
