import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

// One KPI: quiet label, thin icon, one big number, one context line.
// The whole card is the link to the report behind the number.
export default function KpiCard({
  label,
  icon: Icon,
  value,
  loading = false,
  empty = false,
  emptyTitle,
  context,
  footer,
  to,
  tone = "default",
}) {
  const toneClass =
    tone === "error"
      ? "text-traffic-red"
      : tone === "muted"
        ? "text-muted-foreground"
        : "text-foreground";

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-[12px] font-medium text-muted-foreground">{label}</span>
        {Icon && (
          <Icon className="h-[18px] w-[18px] shrink-0 text-muted-foreground/60" strokeWidth={1.5} />
        )}
      </div>

      <div className="mt-4 min-h-[34px]">
        {loading ? (
          <div className="h-8 w-32 animate-pulse rounded-md bg-muted" />
        ) : empty ? (
          <span
            className="digits text-[34px] font-bold leading-none text-muted-foreground/70"
            title={emptyTitle}
          >
            –
          </span>
        ) : (
          <span className={cn("digits text-[34px] font-bold leading-none tracking-tight", toneClass)}>
            {value}
          </span>
        )}
      </div>

      <div className="mt-3 min-h-[16px] text-[12px] text-muted-foreground">
        {loading ? <div className="h-3 w-40 animate-pulse rounded bg-muted" /> : context}
      </div>

      {footer && <div className="mt-3">{footer}</div>}
    </>
  );

  const className =
    "block rounded-[14px] border border-border bg-card p-6 text-start shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:border-primary";

  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}