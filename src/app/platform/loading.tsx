import React from 'react';

export default function PlatformLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading platform console">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
        <div className="h-4 w-40 bg-slate-200 rounded-md" />
        <div className="h-7 w-72 bg-slate-200 rounded-md" />
        <div className="h-3.5 w-80 max-w-full bg-slate-100 rounded-md" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2.5"
          >
            <div className="h-3 w-28 bg-slate-100 rounded" />
            <div className="h-7 w-24 bg-slate-200 rounded" />
            <div className="h-3 w-36 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-11 w-full bg-slate-100 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
