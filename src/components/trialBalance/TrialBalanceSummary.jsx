import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, RefreshCw, Scale } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";
import { checkLabel, tb } from "@/lib/trialBalanceUi";
import { formatCurrency, formatNumber } from "@/lib/format";

const STATUS_ICON = {
  pass: { Icon: CheckCircle2, tone: "text-traffic-green" },
  warn: { Icon: AlertTriangle, tone: "text-traffic-amber" },
  fail: { Icon: AlertCircle, tone: "text-traffic-red" },
};

export default function TrialBalanceSummary({ record, onReanalyze, busy }) {
  const { lang } = useLang();
  const balanced = Math.abs(Number(record.difference || 0)) <= 0.01;
  const signal = record.signal || "red";

  return (
    <Card className="border-border overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-border bg-secondary/30">
        <div>
          <h2 className="font-display font-semibold text-sm text-foreground flex items-center gap-2">
            <Scale className="h-4 w-4 text-primary" />
            {tb(lang, "title")}
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {record.period_month ? `${String(record.period_month).padStart(2, "0")}/${record.period_year}` : ""} ·{" "}
            {record.file_name}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={onReanalyze} disabled={busy}>
          <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} />
          {tb(lang, "reanalyze")}
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 border-b border-border">
        <Stat label={tb(lang, "total_debit")} value={formatCurrency(record.total_debit || 0)} />
        <Stat label={tb(lang, "total_credit")} value={formatCurrency(record.total_credit || 0)} />
        <Stat
          label={tb(lang, "difference")}
          value={formatCurrency(record.difference || 0)}
          tone={balanced ? "text-traffic-green" : "text-traffic-red"}
          hint={balanced ? tb(lang, "balanced") : tb(lang, "unbalanced")}
        />
        <Stat
          label={tb(lang, "score")}
          value={`%${formatNumber(record.score || 0, 0)}`}
          tone={
            signal === "green" ? "text-traffic-green" : signal === "yellow" ? "text-traffic-amber" : "text-traffic-red"
          }
          hint={tb(lang, `signal_${signal}`)}
        />
      </div>

      <div className="p-4">
        <h3 className="text-xs font-semibold text-foreground mb-2">{tb(lang, "checks")}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(record.checks || []).map((check) => {
            const meta = STATUS_ICON[check.status] || STATUS_ICON.warn;
            const Icon = meta.Icon;
            return (
              <div
                key={check.code}
                className="flex items-start gap-2 rounded-lg border border-border px-2.5 py-2"
              >
                <Icon className={cn("h-3.5 w-3.5 mt-0.5 shrink-0", meta.tone)} />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-foreground">{checkLabel(lang, check.code)}</div>
                  <div className="text-[10px] text-muted-foreground truncate">
                    {check.detail || tb(lang, `check_${check.status}`)}
                  </div>
                </div>
                <span className={cn("ms-auto text-[10px] shrink-0", meta.tone)}>
                  {tb(lang, `check_${check.status}`)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value, tone = "text-foreground", hint }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={cn("text-sm font-semibold digits", tone)}>{value}</div>
      {hint && <div className="text-[10px] text-muted-foreground mt-0.5">{hint}</div>}
    </div>
  );
}