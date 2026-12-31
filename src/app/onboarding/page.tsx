'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { provisionTenantOnboardingAction } from '@/modules/platform/actions';
import {
  SAAS_PLANS,
  validateSubdomainSlug,
  type SaaSPlanTier,
} from '@/modules/platform/tenant-management';
import type { BoardAffiliation } from '@/lib/database/types';

const DRAFT_STORAGE_KEY = 'vidyaos_onboarding_draft_v1';

interface OnboardingFormState {
  schoolName: string;
  subdomain: string;
  affiliation: BoardAffiliation;
  campusName: string;
  campusCode: string;
  sessionName: string;
  plan: SaaSPlanTier;
  primaryEmail: string;
}

const DEFAULT_FORM_STATE: OnboardingFormState = {
  schoolName: '',
  subdomain: '',
  affiliation: 'CBSE',
  campusName: 'Main Campus',
  campusCode: 'MAIN-01',
  sessionName: '2026-2027',
  plan: 'GROWTH',
  primaryEmail: '',
};

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [slugEdited, setSlugEdited] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [requiresAuthPrompt, setRequiresAuthPrompt] = useState(false);
  const [provisionedTenantId, setProvisionedTenantId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [formData, setFormData] = useState<OnboardingFormState>(DEFAULT_FORM_STATE);

  useEffect(() => {
    let active = true;
    try {
      const saved = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
      const parsedDraft = saved ? (JSON.parse(saved) as Partial<OnboardingFormState>) : {};
      const urlPlan = new URLSearchParams(window.location.search).get('plan')?.toUpperCase();
      const validPlan: SaaSPlanTier | undefined =
        urlPlan === 'STARTER' || urlPlan === 'GROWTH' || urlPlan === 'ENTERPRISE'
          ? urlPlan
          : undefined;
      if (saved || validPlan) {
        Promise.resolve().then(() => {
          if (active) {
            setFormData((prev) => ({
              ...prev,
              ...parsedDraft,
              ...(validPlan ? { plan: validPlan } : {}),
            }));
          }
        });
      }
    } catch {
      // Ignore storage access restrictions
    }
    return () => {
      active = false;
    };
  }, []);

  const slugify = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30);

  const persistDraft = (state: OnboardingFormState) => {
    try {
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage access restrictions
    }
  };

  const nextStep = () => {
    setValidationError(null);
    setRequiresAuthPrompt(false);

    if (step === 1) {
      if (!formData.schoolName.trim()) {
        setValidationError('Please enter your Official School Name before continuing.');
        return;
      }
      const slugCheck = validateSubdomainSlug(formData.subdomain);
      if (!slugCheck.valid) {
        setValidationError(
          slugCheck.error ||
            'Please provide a lowercase alphanumeric tenant subdomain (e.g. modern-academy).'
        );
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!formData.campusName.trim() || !formData.campusCode.trim()) {
        setValidationError('Campus Name and Campus Code are required.');
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!formData.sessionName.trim()) {
        setValidationError('Please specify an initial academic session year (e.g. 2026-2027).');
        return;
      }

      persistDraft(formData);
      startTransition(async () => {
        const res = await provisionTenantOnboardingAction({
          schoolName: formData.schoolName,
          subdomain: formData.subdomain,
          affiliation: formData.affiliation,
          campusName: formData.campusName,
          campusCode: formData.campusCode,
          sessionName: formData.sessionName,
          planTier: formData.plan,
          primaryEmail: formData.primaryEmail || undefined,
        });

        if (!res.success || !res.provisioned) {
          if (res.code === 'AUTH_REQUIRED') {
            setRequiresAuthPrompt(true);
            setValidationError(
              'Sign in or create an administrator account to launch your live school tenant.'
            );
            return;
          }
          setValidationError(res.error || 'Could not provision workspace. Please check inputs.');
          return;
        }

        try {
          window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // Ignore
        }
        setProvisionedTenantId(res.provisioned.tenant.id);
        setStep(4);
      });
    }
  };

  const prevStep = () => {
    setValidationError(null);
    setRequiresAuthPrompt(false);
    setStep((s) => Math.max(s - 1, 1));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-2xl mx-auto w-full space-y-8">
        {/* Logo & Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 rounded-xl bg-blue-600 items-center justify-center text-white shadow-xs">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Provision Your School on VidyaOS
          </h1>
          <p className="text-sm text-slate-500">
            Set up your multi-tenant environment, campus hierarchy, and academic session in 4 simple steps.
          </p>
        </div>

        {/* Progress Step Indicators */}
        <div className="grid grid-cols-4 gap-2 text-center text-xs font-semibold">
          <div
            className={`p-2 rounded-lg border ${step >= 1 ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-400'}`}
          >
            1. Institution
          </div>
          <div
            className={`p-2 rounded-lg border ${step >= 2 ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-400'}`}
          >
            2. Campus
          </div>
          <div
            className={`p-2 rounded-lg border ${step >= 3 ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-400'}`}
          >
            3. Session &amp; Plan
          </div>
          <div
            className={`p-2 rounded-lg border ${step >= 4 ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-400'}`}
          >
            4. Live Workspace
          </div>
        </div>

        {/* Form Container */}
        <Card className="shadow-xs border-slate-200 bg-white">
          <CardContent className="pt-6">
            {validationError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 space-y-2"
              >
                <p>{validationError}</p>
                {requiresAuthPrompt && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link href="/sign-in?redirect_url=/onboarding">
                      <Button size="sm" className="h-7 text-xs bg-slate-900 hover:bg-slate-800 gap-1">
                        <Lock className="h-3 w-3" /> Sign In to Continue
                      </Button>
                    </Link>
                    <Link href="/sign-up?redirect_url=/onboarding">
                      <Button size="sm" variant="outline" className="h-7 text-xs bg-white">
                        Create School Admin Account
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900">
                    Step 1: School Identity &amp; Subdomain
                  </h2>
                  <p className="text-xs text-slate-500">
                    Provide legal school credentials and your dedicated tenant URL.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Official School Name *
                  </label>
                  <Input
                    placeholder="e.g. Modern Public Academy"
                    value={formData.schoolName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setValidationError(null);
                      setFormData((prev) => ({
                        ...prev,
                        schoolName: nextName,
                        subdomain: slugEdited ? prev.subdomain : slugify(nextName),
                      }));
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dedicated Tenant Subdomain *
                  </label>
                  <div className="flex items-center">
                    <Input
                      placeholder="modern-public-academy"
                      className="rounded-r-none font-mono text-xs"
                      value={formData.subdomain}
                      onChange={(e) => {
                        setSlugEdited(true);
                        setValidationError(null);
                        setFormData({ ...formData, subdomain: slugify(e.target.value) });
                      }}
                    />
                    <span className="px-3 py-2 bg-slate-100 border border-l-0 border-slate-200 rounded-r-lg text-xs text-slate-500 font-mono">
                      .vidyaos.app
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Curriculum / Board Affiliation
                    </label>
                    <select
                      className="w-full text-xs h-9 px-3 border border-slate-200 rounded-lg bg-white"
                      value={formData.affiliation}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          affiliation: e.target.value as BoardAffiliation,
                        })
                      }
                    >
                      <option value="CBSE">CBSE (Central Board of Secondary Education)</option>
                      <option value="ICSE">ICSE / CISCE</option>
                      <option value="State Board">State Secondary Education Board</option>
                      <option value="IB">International Baccalaureate (IB)</option>
                      <option value="Cambridge">Cambridge Assessment International (CAIE)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Principal / Admin Email
                    </label>
                    <Input
                      type="email"
                      placeholder="principal@school.edu.in"
                      value={formData.primaryEmail}
                      onChange={(e) =>
                        setFormData({ ...formData, primaryEmail: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900">
                    Step 2: Primary Physical Campus
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure your flagship campus location and branch code.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Campus Name *
                  </label>
                  <Input
                    value={formData.campusName}
                    onChange={(e) => setFormData({ ...formData, campusName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Campus Code *
                  </label>
                  <Input
                    value={formData.campusCode}
                    onChange={(e) =>
                      setFormData({ ...formData, campusCode: e.target.value.toUpperCase() })
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900">
                    Step 3: Academic Session &amp; Subscription Plan
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define your initial academic cycle and select SaaS capacity quotas.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Session Year *
                  </label>
                  <Input
                    value={formData.sessionName}
                    onChange={(e) => setFormData({ ...formData, sessionName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    SaaS Plan Tier
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(['STARTER', 'GROWTH', 'ENTERPRISE'] as SaaSPlanTier[]).map((tierKey) => {
                      const plan = SAAS_PLANS[tierKey];
                      const active = formData.plan === tierKey;
                      return (
                        <button
                          key={tierKey}
                          type="button"
                          onClick={() => setFormData({ ...formData, plan: tierKey })}
                          className={`text-left rounded-lg border p-3 transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">{plan.name}</div>
                          <div className="text-[11px] font-mono text-blue-700 mt-0.5">
                            Up to {plan.maxStudents.toLocaleString('en-IN')} students
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1">
                            {plan.maxCampuses} campus{plan.maxCampuses > 1 ? 'es' : ''} &bull;{' '}
                            {plan.storageQuotaGB} GB
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-800 flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    Institutional profile settings, initial campus branch, and academic session{' '}
                    <strong>{formData.sessionName}</strong> will be written directly to your
                    school workspace.
                  </span>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="text-center py-6 space-y-4">
                <div className="h-14 w-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Tenant Successfully Provisioned!
                </h2>
                <p className="text-xs text-slate-600 max-w-sm mx-auto">
                  {formData.schoolName || 'Your School'} is now registered on{' '}
                  <span className="font-mono font-bold text-blue-600">
                    {formData.subdomain || 'school'}.vidyaos.app
                  </span>{' '}
                  with persistent PostgreSQL tenant state enabled.
                </p>
                {provisionedTenantId && (
                  <p className="text-[11px] font-mono text-slate-500">
                    Workspace ID: <span className="font-semibold text-slate-700">{provisionedTenantId}</span>
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-left bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Primary Campus</span>
                    <span className="font-semibold text-slate-900">
                      {formData.campusName} ({formData.campusCode})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Board Affiliation</span>
                    <span className="font-semibold text-slate-900">{formData.affiliation}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Academic Session</span>
                    <span className="font-semibold text-slate-900">{formData.sessionName}</span>
                  </div>
                </div>
                <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Link href="/portal/admin">
                    <Button size="lg" className="w-full gap-2 bg-blue-600 hover:bg-blue-700">
                      <span>Enter School Admin Portal</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/platform">
                    <Button size="lg" variant="outline" className="w-full gap-2">
                      <span>View Platform Directory</span>
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            {step < 4 && (
              <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                {step > 1 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={prevStep}
                    disabled={isPending}
                    className="gap-1 text-xs"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </Button>
                ) : (
                  <div />
                )}
                <Button
                  size="sm"
                  onClick={nextStep}
                  disabled={isPending}
                  className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Provisioning Workspace...
                    </>
                  ) : (
                    <>
                      <span>{step === 3 ? 'Provision & Launch School' : 'Continue'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="text-center text-xs text-slate-400">
        VidyaOS Enterprise Multi-Tenant School ERP &bull; Protected by Clerk Auth &amp; Supabase RLS
      </div>
    </div>
  );
}
