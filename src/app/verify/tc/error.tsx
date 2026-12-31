'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCcw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function VerifyTcError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[VerifyTcErrorBoundary]', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full rounded-xl border border-rose-200 bg-white p-6 text-center space-y-4 shadow-xs">
        <div className="mx-auto h-11 w-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">
            Verification Registry Temporarily Unavailable
          </h2>
          <p className="text-xs text-slate-500">
            We could not reach the document verification registry right now. Please retry in a moment.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-1">
          <Button type="button" size="sm" onClick={() => reset()} className="gap-1.5 text-xs">
            <RefreshCcw className="h-3.5 w-3.5" /> Retry Verification
          </Button>
          <Link href="/">
            <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" /> Back Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
