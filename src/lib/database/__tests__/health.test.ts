import { describe, it, expect, vi } from 'vitest';
import {
  checkDatabaseHealth,
  resolveSupabaseHealthCredentials,
  type SupabaseHealthClient,
} from '../health';
import { GET as healthGet } from '@/app/api/health/route';

describe('Database health check', () => {
  it('detects unconfigured or mock credentials accurately', () => {
    expect(resolveSupabaseHealthCredentials({})).toBeNull();
    expect(
      resolveSupabaseHealthCredentials({
        NEXT_PUBLIC_SUPABASE_URL: 'https://mock-school-erp.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'mock-service-key',
      })
    ).toBeNull();

    const valid = resolveSupabaseHealthCredentials({
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'ey-real-anon-key',
    });
    expect(valid).toEqual({
      url: 'https://example.supabase.co',
      key: 'ey-real-anon-key',
    });
  });

  it('returns mock status with zero latency when Supabase env vars are missing', async () => {
    const res = await checkDatabaseHealth({ env: {} });
    expect(res.database).toBe('mock');
    expect(res.latencyMs).toBe(0);
    expect(res.message).toContain('in-memory repository');
  });

  it('returns connected status and executes a head query when healthy', async () => {
    const selectMock = vi.fn().mockResolvedValue({ error: null });
    const mockClient: SupabaseHealthClient = {
      from: vi.fn().mockReturnValue({ select: selectMock }),
    };

    const res = await checkDatabaseHealth({ client: mockClient });
    expect(res.database).toBe('connected');
    expect(res.latencyMs).toBeGreaterThanOrEqual(0);
    expect(mockClient.from).toHaveBeenCalledWith('tenants');
    expect(selectMock).toHaveBeenCalledWith('id', { count: 'exact', head: true });
  });

  it('returns degraded status when Postgres returns an error or throws', async () => {
    const errorClient: SupabaseHealthClient = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockResolvedValue({ error: { message: 'connection refused' } }),
      }),
    };
    const errRes = await checkDatabaseHealth({ client: errorClient });
    expect(errRes.database).toBe('degraded');
    expect(errRes.message).toBe('connection refused');

    const throwingClient: SupabaseHealthClient = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockRejectedValue(new Error('getaddrinfo ENOTFOUND')),
      }),
    };
    const throwRes = await checkDatabaseHealth({ client: throwingClient });
    expect(throwRes.database).toBe('degraded');
    expect(throwRes.message).toContain('ENOTFOUND');
  });

  it('returns HTTP 200 JSON from GET /api/health in mock CI environment', async () => {
    const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const originalService = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const originalAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    try {
      const response = await healthGet();
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.status).toBe('healthy');
      expect(body.database).toBe('mock');
      expect(body.services.database).toBe('in-memory-mock');
    } finally {
      if (originalUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
      if (originalService !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = originalService;
      if (originalAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnon;
    }
  });
});
