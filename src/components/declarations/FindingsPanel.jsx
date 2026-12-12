import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";

const SEVERITY = {
  error: { icon: ShieldAlert, tone: "text-destructive", chip: "bg-destructive/10 text-destructive border-destructive/30" },
  warn: { icon: AlertTriangle, tone: "text-traffic-amber", chip: "bg-traffic-amber/10 text-traffic-amber border-traffic-amber/40" },
  info: { icon: Info, tone: "text-muted-foreground", chip: "bg-muted text-muted-foreground border-border" },
};

export default function FindingsPanel({ findings = [] }) {
  const { lang } = useLang();
  const errors = findings.filter((f) => f.severity === "error").length;
  const warns = findings.filter((f) => f.severity === "warn").length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{dt(lang, "review.findings")}</h3>
        <span className="text-[11px] text-muted-foreground digits">
          {errors} · {warns}
        </span>
      </div>

      {findings.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-traffic-green/40 bg-traffic-green/5 px-3 py-2 text-xs text-traffic-green">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {dt(lang, "review.no_findings")}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {findings.map((finding, index) => {
            const meta = SEVERITY[finding.severity] || SEVERITY.info;
            const Icon = meta.icon;
            return (
              <li
                key={`${finding.rule_code}-${finding.field_code}-${index}`}
                className="rounded-lg border border-border px-3 py-2 space-y-1"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <Icon className={cn("h-3.5 w-3.5 shrink-0", meta.tone)} />
                  <span className={cn("rounded border px-1.5 py-0.5 text-[10px] font-medium", meta.chip)}>
                    {finding.rule_code}
                  </span>
                  <span className="text-xs font-medium text-foreground" dir="ltr">
                    {finding.title_tr}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {dt(lang, `audit.${finding.severity}`)}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed" dir="ltr">
                  {finding.message_tr}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}