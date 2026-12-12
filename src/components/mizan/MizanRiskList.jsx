import React from "react";
import { AlertTriangle, Info } from "lucide-react";
import { mt } from "@/lib/mizanUi";
import { cn } from "@/lib/utils";

// The risk flags of a month: kasa, ortaklar, avanslar, peşin giderler, stok, KKEG.
export default function MizanRiskList({ flags = [], lang }) {
  if (!flags.length) {
    return <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">{mt(lang, "risk.empty")}</p>;
  }
  return (
    <div className="space-y-2">
      {flags.map((flag) => {
        const Icon = flag.severity === "info" ? Info : AlertTriangle;
        return (
          <div key={flag.code} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
            <Icon
              className={cn(
                "mt-0.5 h-4 w-4 shrink-0",
                flag.severity === "info" ? "text-muted-foreground" : "text-traffic-amber"
              )}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground">{flag.title_tr}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">{flag.message_tr}</div>
            </div>
            <span className="ms-auto shrink-0 text-[10px] font-medium text-muted-foreground" dir="ltr">
              {flag.code}
            </span>
          </div>
        );
      })}
    </div>
  );
}