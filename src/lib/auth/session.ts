import { auth, currentUser } from '@clerk/nextjs/server';
import type { AuthContext } from '@/lib/permissions/evaluator';
import { MOCK_TENANT } from '@/lib/database/mock-data';
import { createAdminSupabase } from '@/lib/database/supabase';
import { resolveSupabaseHealthCredentials } from '@/lib/database/health';

export const VALID_ROLE_KEYS = [
  'platform_super_admin',
  'school_admin',
  'principal',
  'accountant',
  'teacher',
  'parent',
  'student',
] as const;

export type ValidRoleKey = (typeof VALID_ROLE_KEYS)[number];

let testAuthOverride: AuthContext | null = null;

/**
 * Allows automated Vitest suites to test explicit roles/tenants without Clerk request storage.
 */
export function setTestAuthContextOverride(context: AuthContext | null): void {
  if (process.env.NODE_ENV !== 'test' && process.env.VITEST !== 'true') {
    throw new Error('Test auth overrides are strictly forbidden outside test environments.');
  }
  testAuthOverride = context;
}

export function isValidRoleKey(role: unknown): role is ValidRoleKey {
  return typeof role === 'string' && (VALID_ROLE_KEYS as readonly string[]).includes(role);
}

export function getHomeRouteForRole(roleKey: string): string {
  switch (roleKey) {
    case 'platform_super_admin':
      return '/platform';
    case 'school_admin':
    case 'principal':
    case 'accountant':
      return '/portal/admin';
    case 'teacher':
      return '/portal/teacher';
    case 'parent':
      return '/portal/parent';
    case 'student':
      return '/portal/student';
    default:
      return '/onboarding';
  }
}

export function canAccessPortalGroup(roleKey: string, allowedRoles: readonly string[]): boolean {
  return allowedRoles.includes(roleKey);
}

function isNextInternalSignal(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const digest = (err as { digest?: unknown }).digest;
  return (
    typeof digest === 'string' &&
    (digest.startsWith('NEXT_REDIRECT') ||
      digest.startsWith('NEXT_NOT_FOUND') ||
      digest === 'DYNAMIC_SERVER_USAGE')
  );
}

/**
 * Resolves verified server-side identity & tenant context from Clerk + Postgres memberships.
 * Never falls back to a privileged admin user outside the automated test harness.
 */
export async function getVerifiedAuthContext(requestedTenantId?: string): Promise<AuthContext> {
  const isTestEnv = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

  if (isTestEnv) {
    if (testAuthOverride) {
      return {
        ...testAuthOverride,
        tenantId: requestedTenantId || testAuthOverride.tenantId,
      };
    }
    return {
      userId: 'usr-test-admin-1',
      tenantId: requestedTenantId || MOCK_TENANT.id,
      roleKey: 'school_admin',
      campusId: 'campus-vk-01',
      email: 'admin@dpga.edu.in',
      fullName: 'Shri Vikramaditya (School Admin)',
    };
  }

  let session: Awaited<ReturnType<typeof auth>>;
  try {
    session = await auth();
  } catch (err) {
    if (isNextInternalSignal(err)) throw err;
    throw new Error('Unauthorized: Unable to verify authentication session.');
  }

  if (!session.userId) {
    throw new Error('Unauthorized: Authentication required.');
  }

  const clerkUserId = session.userId;
  const claims = (session.sessionClaims || {}) as Record<string, unknown>;
  const claimPublicMeta = (claims.publicMetadata || claims.public_metadata || {}) as Record<
    string,
    unknown
  >;

  let resolvedRole: string = isValidRoleKey(claimPublicMeta.roleKey)
    ? claimPublicMeta.roleKey
    : session.orgRole === 'org:admin'
      ? 'school_admin'
      : 'unassigned';
  let resolvedTenantId =
    (typeof claimPublicMeta.tenantId === 'string' && claimPublicMeta.tenantId.trim()) ||
    session.orgSlug ||
    MOCK_TENANT.id;
  let resolvedCampusId =
    (typeof claimPublicMeta.campusId === 'string' && claimPublicMeta.campusId.trim()) ||
    'campus-vk-01';
  let resolvedEmail = typeof claims.email === 'string' ? claims.email : undefined;
  let resolvedFullName = typeof claims.fullName === 'string' ? claims.fullName : undefined;

  // Query PostgreSQL tenant_memberships when live Supabase credentials are configured
  if (resolveSupabaseHealthCredentials()) {
    try {
      const supabase = createAdminSupabase();
      const { data: membershipRow } = await supabase
        .from('tenant_memberships')
        .select(
          'tenant_id, campus_id, status, roles(key), users!inner(clerk_user_id, email, full_name)'
        )
        .eq('users.clerk_user_id', clerkUserId)
        .eq('status', 'active')
        .maybeSingle();

      if (membershipRow) {
        const rawRoles = membershipRow.roles as
          | { key?: string }
          | Array<{ key?: string }>
          | null;
        const dbRoleKey = Array.isArray(rawRoles) ? rawRoles[0]?.key : rawRoles?.key;
        const rawUsers = membershipRow.users as
          | { email?: string; full_name?: string }
          | Array<{ email?: string; full_name?: string }>
          | null;
        const dbUser = Array.isArray(rawUsers) ? rawUsers[0] : rawUsers;

        if (isValidRoleKey(dbRoleKey)) {
          resolvedRole = dbRoleKey;
        }
        if (typeof membershipRow.tenant_id === 'string' && membershipRow.tenant_id) {
          resolvedTenantId = membershipRow.tenant_id;
        }
        if (typeof membershipRow.campus_id === 'string' && membershipRow.campus_id) {
          resolvedCampusId = membershipRow.campus_id;
        }
        if (dbUser?.email) resolvedEmail = dbUser.email;
        if (dbUser?.full_name) resolvedFullName = dbUser.full_name;
      }
    } catch {
      // Fall back safely to Clerk verified server publicMetadata below
    }
  }

  // Enrich from Clerk currentUser() server-controlled publicMetadata when claims omit role/profile
  if (resolvedRole === 'unassigned' || !resolvedFullName || !resolvedEmail) {
    try {
      const user = await currentUser();
      if (user) {
        const userMeta = (user.publicMetadata || {}) as Record<string, unknown>;
        if (resolvedRole === 'unassigned' && isValidRoleKey(userMeta.roleKey)) {
          resolvedRole = userMeta.roleKey;
        }
        if (typeof userMeta.tenantId === 'string' && userMeta.tenantId.trim()) {
          resolvedTenantId = userMeta.tenantId.trim();
        }
        if (typeof userMeta.campusId === 'string' && userMeta.campusId.trim()) {
          resolvedCampusId = userMeta.campusId.trim();
        }
        if (!resolvedEmail) {
          resolvedEmail = user.emailAddresses[0]?.emailAddress;
        }
        if (!resolvedFullName) {
          const composed = `${user.firstName || ''} ${user.lastName || ''}`.trim();
          resolvedFullName = composed || user.username || resolvedEmail || 'Authenticated User';
        }
      }
    } catch (err) {
      if (isNextInternalSignal(err)) throw err;
    }
  }

  if (
    requestedTenantId &&
    requestedTenantId !== resolvedTenantId &&
    resolvedRole !== 'platform_super_admin'
  ) {
    throw new Error('Forbidden: Cross-tenant access denied.');
  }

  return {
    userId: clerkUserId,
    tenantId: requestedTenantId || resolvedTenantId,
    roleKey: resolvedRole,
    campusId: resolvedCampusId,
    email: resolvedEmail,
    fullName: resolvedFullName || 'Authenticated User',
  };
}
