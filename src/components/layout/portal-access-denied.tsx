import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowRight, Home } from 'lucide-react';
import { getHomeRouteForRole } from '@/lib/auth/session';

interface PortalAccessDeniedProps {
  roleKey: string;
  requiredPortal: string;
}

export function PortalAccessDenied({ roleKey, requiredPortal }: PortalAccessDeniedProps) {
  const homeHref = getHomeRouteForRole(roleKey);
  const homeLabel =
    roleKey === 'unassigned'
      ? 'Complete School Onboarding'
      : `Return to ${roleKey.replace(/_/g, ' ')} Portal`;

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-6 shadow-xs text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-slate-900">Access Restricted</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Your signed-in role (
            <span className="font-mono font-semibold text-slate-900">{roleKey}</span>) does not
            have permission to access the <span className="font-semibold">{requiredPortal}</span>{' '}
            workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Link
            href={homeHref}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <span className="capitalize">{homeLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
