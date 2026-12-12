import React from "react";

// First paint of the dashboard: skeletons, never a spinner.
export default function OverviewSkeleton() {
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <div
            key={card}
            className="rounded-[14px] border border-border bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          >
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
            <div className="mt-5 h-8 w-32 animate-pulse rounded bg-muted" />
            <div className="mt-3 h-3 w-40 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {[0, 1].map((card) => (
            <div
              key={card}
              className="rounded-[14px] border border-border bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
            >
              <div className="h-3 w-32 animate-pulse rounded bg-muted" />
              <div className="mt-5 h-48 w-full animate-pulse rounded-lg bg-muted" />
            </div>
          ))}
        </div>
        <div className="space-y-6">
          {[0, 1].map((card) => (
            <div
              key={card}
              className="rounded-[14px] border border-border bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
            >
              <div className="h-3 w-28 animate-pulse rounded bg-muted" />
              <div className="mt-5 space-y-3">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="h-9 animate-pulse rounded bg-muted" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}