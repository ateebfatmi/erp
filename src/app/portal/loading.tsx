import React from 'react';

export default function PortalLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading portal workspace">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
        <div className="h-4 w-36 bg-slate-200 rounded-md" />
        <div className="h-7 w-72 bg-slate-200 rounded-md" />
        <div className="h-3.5 w-96 max-w-full bg-slate-100 rounded-md" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2.5"
          >
            <div className="h-3 w-24 bg-slate-100 rounded" />
            <div className="h-7 w-20 bg-slate-200 rounded" />
            <div className="h-3 w-32 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="h-5 w-48 bg-slate-200 rounded" />
          <div className="h-8 w-32 bg-slate-100 rounded-lg" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-10 w-full bg-slate-100 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
