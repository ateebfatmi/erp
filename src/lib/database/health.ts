import { createClient } from '@supabase/supabase-js';

export type DatabaseConnectionStatus = 'connected' | 'degraded' | 'mock';

export interface DatabaseHealthResult {
  database: DatabaseConnectionStatus;
  latencyMs: number;
  message?: string;
}

export interface SupabaseHealthClient {
  from: (table: string) => {
    select: (
      columns: string,
      options?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }
    ) => PromiseLike<{ error: { message?: string } | null }>;
  };
}

/**
 * Resolves whether live Supabase credentials (non-placeholder URL + key) are present.
 */
export function resolveSupabaseHealthCredentials(
  env: Record<string, string | undefined> = process.env
): { url: string; key: string } | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const key =
    env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    '';

  const hasValidUrl = url.startsWith('http') && !url.includes('mock-school-erp');
  const hasValidKey = key.length > 0 && !key.startsWith('mock-');

  if (!hasValidUrl || !hasValidKey) {
    return null;
  }

  return { url, key };
}

/**
 * Executes a lightweight Postgres head query via Supabase PostgREST to verify connectivity
 * and register database activity (preventing free-tier auto-pause).
 */
export async function checkDatabaseHealth(options?: {
  client?: SupabaseHealthClient;
  env?: Record<string, string | undefined>;
}): Promise<DatabaseHealthResult> {
  const startedAt = Date.now();
  let client = options?.client;

  if (!client) {
    const creds = resolveSupabaseHealthCredentials(options?.env);
    if (!creds) {
      return {
        database: 'mock',
        latencyMs: 0,
        message: 'Supabase environment variables not configured; using in-memory repository.',
      };
    }

    client = createClient(creds.url, creds.key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }) as unknown as SupabaseHealthClient;
  }

  try {
    const { error } = await client
      .from('tenants')
      .select('id', { count: 'exact', head: true });

    const latencyMs = Math.max(0, Date.now() - startedAt);

    if (error) {
      return {
        database: 'degraded',
        latencyMs,
        message: error.message || 'Supabase health query returned an error.',
      };
    }

    return {
      database: 'connected',
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Math.max(0, Date.now() - startedAt);
    const message = err instanceof Error ? err.message : 'Unable to reach Supabase Postgres.';
    return {
      database: 'degraded',
      latencyMs,
      message,
    };
  }
}
