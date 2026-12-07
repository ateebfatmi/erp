'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">Something went wrong in this module</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {error.message || 'An unexpected interruption occurred while rendering this portal view.'}
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-slate-400">Ref: {error.digest}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button type="button" size="sm" onClick={reset} className="gap-1.5 cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </Button>
          <Link href="/portal/admin">
            <Button type="button" size="sm" variant="outline" className="gap-1.5 cursor-pointer">
              <Home className="w-3.5 h-3.5" />
              <span>Portal Home</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
