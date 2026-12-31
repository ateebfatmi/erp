import { afterEach, describe, expect, it } from 'vitest';
import { setTestAuthContextOverride } from '@/lib/auth/session';
import {
  setDomainPersistenceAdapter,
  type DomainPersistenceAdapter,
} from '@/lib/database/domain-persistence';
import { repository } from '@/lib/database/repository';
import {
  provisionTenantOnboardingAction,
  submitDemoConsultationAction,
  togglePlatformTenantStatusAction,
} from '../actions';

describe('Tenant Self-Service Onboarding & Platform Registry', () => {
  afterEach(() => {
    setTestAuthContextOverride(null);
    setDomainPersistenceAdapter(null);
    repository.clearMemoryCacheForTests();
  });

  it('provisions a new school tenant, persists across cold start, and blocks duplicates', async () => {
    const dbRows = new Map<string, unknown>();
    const adapter: DomainPersistenceAdapter = {
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    };
    setDomainPersistenceAdapter(adapter);

    setTestAuthContextOverride({
      userId: 'user-onboarding-1',
      tenantId: 'tenant-new-school',
      roleKey: 'unassigned',
    });

    const result = await provisionTenantOnboardingAction({
      schoolName: 'Modern Global Vidyalaya',
      subdomain: 'modern-global',
      affiliation: 'CBSE',
      campusName: 'Flagship South Campus',
      campusCode: 'MGV-01',
      sessionName: '2026-2027',
      planTier: 'ENTERPRISE',
      primaryEmail: 'principal@modernglobal.edu.in',
    });

    expect(result.success).toBe(true);
    expect(result.provisioned?.tenant.subdomain).toBe('modern-global');
    expect(result.provisioned?.tenant.planTier).toBe('ENTERPRISE');
    expect(result.provisioned?.campus.code).toBe('MGV-01');
    expect(result.provisioned?.session.name).toBe('2026-2027');

    // Wipe in-memory repository cache and confirm Postgres domain persistence holds new tenant
    repository.clearMemoryCacheForTests();
    const tenants = await repository.listPlatformTenants();
    expect(tenants.some((t) => t.subdomain === 'modern-global')).toBe(true);

    const savedSettings = await repository.getSchoolSettings('tenant-new-school');
    expect(savedSettings.schoolName).toBe('Modern Global Vidyalaya');
    expect(savedSettings.schoolCode).toBe('MGV-01');

    // Duplicate subdomain is rejected
    const duplicate = await provisionTenantOnboardingAction({
      schoolName: 'Another School',
      subdomain: 'modern-global',
      affiliation: 'ICSE',
      campusName: 'North',
      campusCode: 'N-01',
      sessionName: '2026-2027',
    });
    expect(duplicate.success).toBe(false);
    expect(duplicate.code).toBe('VALIDATION');
  });

  it('rejects non-admin portal roles like parent from provisioning tenants', async () => {
    setTestAuthContextOverride({
      userId: 'user-parent-1',
      tenantId: 'tenant-dpga-delhi',
      roleKey: 'parent',
    });

    const blocked = await provisionTenantOnboardingAction({
      schoolName: 'Unauthorized School',
      subdomain: 'unauth-school',
      affiliation: 'CBSE',
      campusName: 'Main',
      campusCode: 'M-01',
      sessionName: '2026-2027',
    });

    expect(blocked.success).toBe(false);
    expect(blocked.code).toBe('FORBIDDEN');
  });

  it('toggles tenant operational status with tenant:manage RBAC and persists across cold starts', async () => {
    const dbRows = new Map<string, unknown>();
    setDomainPersistenceAdapter({
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    });

    setTestAuthContextOverride({
      userId: 'user-parent-1',
      tenantId: 'tenant-dpga-delhi',
      roleKey: 'parent',
    });
    const blocked = await togglePlatformTenantStatusAction('tenant-dpga-delhi');
    expect(blocked.success).toBe(false);

    setTestAuthContextOverride({
      userId: 'super-1',
      tenantId: 'tenant-dpga-delhi',
      roleKey: 'platform_super_admin',
    });
    const toggled = await togglePlatformTenantStatusAction('tenant-dpga-delhi');
    expect(toggled.success).toBe(true);
    expect(toggled.tenants?.find((t) => t.id === 'tenant-dpga-delhi')?.status).toBe('SUSPENDED');

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.listPlatformTenants();
    expect(reloaded.find((t) => t.id === 'tenant-dpga-delhi')?.status).toBe('SUSPENDED');
  });

  it('validates and persists demo consultation leads across cold starts', async () => {
    const dbRows = new Map<string, unknown>();
    setDomainPersistenceAdapter({
      async load<T>(tenantId: string, domainKey: string): Promise<T | null> {
        const val = dbRows.get(`${tenantId}:${domainKey}`);
        return val === undefined ? null : (structuredClone(val) as T);
      },
      async save<T>(tenantId: string, domainKey: string, payload: T): Promise<void> {
        dbRows.set(`${tenantId}:${domainKey}`, structuredClone(payload));
      },
    });

    const invalid = await submitDemoConsultationAction({
      contactName: 'A',
      officialEmail: 'invalid-email',
      phone: '123',
      institutionCity: '',
    });
    expect(invalid.success).toBe(false);

    const submitted = await submitDemoConsultationAction({
      contactName: 'Dr. Meera Nair',
      officialEmail: 'principal@greenvalley.edu.in',
      phone: '+91 98111 22334',
      institutionCity: 'Green Valley Public School — Pune',
    });
    expect(submitted.success).toBe(true);
    expect(submitted.consultationId).toMatch(/^demo-/i);

    repository.clearMemoryCacheForTests();
    const reloaded = await repository.listDemoConsultations();
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0]?.officialEmail).toBe('principal@greenvalley.edu.in');
    expect(reloaded[0]?.institutionCity).toBe('Green Valley Public School — Pune');
  });
});
