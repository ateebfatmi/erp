import { createAdminSupabase } from './supabase';
import { resolveSupabaseHealthCredentials } from './health';

export interface DomainPersistenceAdapter {
  load<T>(tenantId: string, domainKey: string): Promise<T | null>;
  save<T>(tenantId: string, domainKey: string, payload: T): Promise<void>;
}

let testAdapter: DomainPersistenceAdapter | null = null;

export function setDomainPersistenceAdapter(adapter: DomainPersistenceAdapter | null): void {
  if (process.env.NODE_ENV !== 'test' && process.env.VITEST !== 'true') {
    throw new Error('Custom persistence adapters are only allowed inside test environments.');
  }
  testAdapter = adapter;
}

const supabaseAdapter: DomainPersistenceAdapter = {
  async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
    if (!resolveSupabaseHealthCredentials()) {
      return null;
    }
    try {
      const supabase = createAdminSupabase();
      const { data, error } = await supabase
        .from('erp_domain_states')
        .select('payload')
        .eq('tenant_id', tenantId)
        .eq('domain_key', domainKey)
        .maybeSingle();

      if (error || !data || data.payload === undefined || data.payload === null) {
        return null;
      }
      return data.payload as T;
    } catch {
      return null;
    }
  },

  async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
    if (!resolveSupabaseHealthCredentials()) {
      return;
    }
    try {
      const supabase = createAdminSupabase();
      await supabase.from('erp_domain_states').upsert(
        {
          tenant_id: tenantId,
          domain_key: domainKey,
          payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'tenant_id,domain_key' }
      );
    } catch {
      // Non-fatal in transient connectivity loss; memory cache stays consistent
    }
  },
};

export async function loadPersistedDomain<T>(
  tenantId: string,
  domainKey: string
): Promise<T | null> {
  if (testAdapter) {
    return testAdapter.load<T>(tenantId, domainKey);
  }
  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') {
    return null;
  }
  return supabaseAdapter.load<T>(tenantId, domainKey);
}

export async function savePersistedDomain<T>(
  tenantId: string,
  domainKey: string,
  payload: T
): Promise<void> {
  if (testAdapter) {
    await testAdapter.save(tenantId, domainKey, payload);
    return;
  }
  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') {
    return;
  }
  await supabaseAdapter.save(tenantId, domainKey, payload);
}
