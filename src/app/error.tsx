'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-slate-900">Unable to load VidyaOS view</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            {error.message || 'An unexpected application error occurred.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button type="button" size="sm" onClick={reset} className="gap-1.5 cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </Button>
          <Link href="/">
            <Button type="button" size="sm" variant="outline" className="gap-1.5 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to VidyaOS</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
