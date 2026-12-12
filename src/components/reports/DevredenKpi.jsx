import React from "react";
import { Link } from "react-router-dom";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { fmtDate } from "@/lib/reportPeriods";
import { cn } from "@/lib/utils";

function SmallCard({ label, children, tone = "" }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("mt-1 text-base font-semibold digits", tone || "text-foreground")}>{children}</div>
    </div>
  );
}

export default function DevredenKpi({ kpi, lang }) {
  if (!kpi) {
    return (
      <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
        {rt(lang, "rep.dv.none")}
      </div>
    );
  }

  const { latest, mode, devreden, payable, change, changePct, monthsToConsume, continuity } = kpi;
  const amount = mode === "payable" ? payable : devreden;
  const changeTone = change === null || change === 0 ? "" : change < 0 ? "text-traffic-green" : "text-destructive";

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border bg-card px-6 py-5">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {rt(lang, mode === "payable" ? "rep.dv.payable" : "rep.dv.latest")}
        </div>
        <div className={cn("mt-3 text-5xl font-semibold leading-none tracking-tight digits", mode === "payable" ? "text-destructive" : "text-foreground")}>
          {latest.docId ? (
            <Link to={`/declarations/${latest.docId}`} className="hover:underline">
              {formatNumber(amount)}
            </Link>
          ) : (
            formatNumber(amount)
          )}
          <span className="ms-2 text-xl font-medium text-muted-foreground">TL</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="font-medium text-foreground">
            {monthName(latest.month, lang)} {latest.year}
          </span>
          <span>·</span>
          <span>{rt(lang, latest.source === "slip" ? "rep.dv.srcSlip" : "rep.dv.srcDecl")}</span>
          {latest.isCorrection && (
            <span className="rounded bg-traffic-amber/10 px-1.5 py-0.5 font-medium text-traffic-amber">
              {rt(lang, "rep.dv.correction")}
            </span>
          )}
          {latest.approvedAt && (
            <span>
              · {rt(lang, "rep.dv.approvedAt")}: {fmtDate(latest.approvedAt)}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SmallCard label={rt(lang, "rep.dv.change")} tone={changeTone}>
          {change === null ? (
            "—"
          ) : (
            <>
              {change > 0 ? "+" : ""}
              {formatNumber(change)}
              {changePct !== null && (
                <span className="ms-1 text-xs font-medium">({changePct > 0 ? "+" : ""}{formatNumber(changePct, 1)}%)</span>
              )}
            </>
          )}
        </SmallCard>

        <SmallCard label={rt(lang, "rep.dv.monthsToConsume")}>
          {monthsToConsume === null ? rt(lang, "rep.dv.never") : formatNumber(monthsToConsume, 1)}
        </SmallCard>

        <SmallCard label={rt(lang, "rep.dv.continuity")}>
          {continuity.ok === null ? (
            <span className="text-sm font-medium text-muted-foreground">
              {latest.source === "slip" ? "—" : rt(lang, "rep.dv.noPrev")}
            </span>
          ) : continuity.ok ? (
            <span className="text-sm font-medium text-traffic-green">{rt(lang, "rep.dv.ok")}</span>
          ) : (
            <Link to={`/declarations/${latest.docId}`} className="text-sm font-medium text-destructive hover:underline">
              {rt(lang, "rep.dv.diff")} {formatNumber(continuity.diff)} TL
            </Link>
          )}
        </SmallCard>
      </div>
    </div>
  );
}