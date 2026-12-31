import React from 'react';

export default function VerifyTcLoading() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 w-64 rounded-lg bg-slate-200 mx-auto" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-200 mx-auto" />
        <div className="h-44 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="h-10 rounded-lg bg-slate-100" />
          <div className="flex gap-2">
            <div className="h-7 w-28 rounded-full bg-slate-100" />
            <div className="h-7 w-28 rounded-full bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
