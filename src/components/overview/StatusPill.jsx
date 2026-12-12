import React from "react";
import { rt } from "@/lib/reportsI18n";
import { STATUS } from "@/lib/overviewUi";
import { cn } from "@/lib/utils";

// Status is always dot + text, never color alone.
export default function StatusPill({ state = "missing", lang, className }) {
  const meta = STATUS[state] || STATUS.missing;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground/75",
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)} aria-hidden="true" />
      {rt(lang, meta.key)}
    </span>
  );
}