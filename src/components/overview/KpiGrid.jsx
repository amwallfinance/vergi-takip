import React from "react";
import { CalendarClock, Landmark, ShieldAlert, Wallet } from "lucide-react";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { tl } from "@/lib/overviewUi";
import { cn } from "@/lib/utils";
import KpiCard from "./KpiCard";
import Sparkline from "./Sparkline";

// The four headline figures. Every card links to the report behind its number.
export default function KpiGrid({ lang, devreden, spark = [], stateMonth, due, findings, loading = false }) {
  const latest = devreden?.latest || null;
  const change = devreden?.change;
  const hasChange = change !== null && change !== undefined;

  const devredenContext = latest ? (
    <>
      {devreden.mode === "payable" && (
        <span className="font-medium text-destructive">
          {rt(lang, "rep.dv.kpi.payable")} {tl(devreden.payable)} ·{" "}
        </span>
      )}
      <span>
        {monthName(latest.month, lang)} {latest.year}
      </span>
      {hasChange && (
        <>
          {" · "}
          <span className="font-semibold text-primary">
            {change >= 0 ? "▲" : "▼"} {formatNumber(Math.abs(devreden.changePct ?? 0), 0)}%
          </span>{" "}
          <span>{rt(lang, "rep.dv.kpi.vsPrev")}</span>
        </>
      )}
    </>
  ) : (
    rt(lang, "rep.ov.kpi.noDevreden")
  );

  const dueContext =
    due.count === 0 ? (
      rt(lang, "rep.ov.kpi.noDue")
    ) : (
      <>
        {due.count} {rt(lang, "rep.ov.kpi.deadlines")} · {rt(lang, "rep.ov.kpi.nearest")}{" "}
        <span className={cn(due.nearest !== null && due.nearest < 3 && "font-semibold text-traffic-amber")}>
          {due.nearest} {rt(lang, "rep.ov.kpi.days")}
        </span>
      </>
    );

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label={rt(lang, "rep.ov.kpi.devreden")}
        icon={Landmark}
        to="/reports/devreden"
        loading={loading}
        empty={!loading && !devreden}
        emptyTitle={rt(lang, "rep.ov.noDoc")}
        value={devreden ? tl(devreden.devreden) : null}
        context={devredenContext}
        footer={spark.length > 1 ? <Sparkline values={spark} /> : null}
      />

      <KpiCard
        label={rt(lang, "rep.ov.kpi.state")}
        icon={Wallet}
        to="/reports/cost"
        loading={loading}
        empty={!loading && (!stateMonth || !stateMonth.has)}
        emptyTitle={rt(lang, "rep.ov.noDoc")}
        value={stateMonth ? tl(stateMonth.total) : null}
        context={
          stateMonth?.has ? (
            <>
              {rt(lang, "rep.ov.kpi.tax")} <span className="digits text-foreground">{tl(stateMonth.tax)}</span>
              {" · SGK "}
              <span className="digits text-foreground">{tl(stateMonth.sgk)}</span>
            </>
          ) : (
            rt(lang, "rep.ov.kpi.noState")
          )
        }
      />

      <KpiCard
        label={rt(lang, "rep.ov.kpi.due10")}
        icon={CalendarClock}
        to="/obligations"
        empty={due.count > 0 && due.total === null}
        emptyTitle={rt(lang, "rep.ov.noDoc")}
        value={due.count === 0 ? "0" : due.total === null ? null : tl(due.total)}
        context={dueContext}
      />

      <KpiCard
        label={rt(lang, "rep.ov.kpi.findings")}
        icon={ShieldAlert}
        to="/reports/findings"
        value={findings.errors}
        tone={findings.errors > 0 ? "error" : "default"}
        context={
          findings.total === 0 ? (
            rt(lang, "rep.ov.kpi.noFindings")
          ) : (
            <>
              <span className="font-medium text-traffic-red">
                {findings.errors} {rt(lang, "rep.ov.kpi.errors")}
              </span>
              {" · "}
              <span className="font-medium text-traffic-amber">
                {findings.warnings} {rt(lang, "rep.ov.kpi.warnings")}
              </span>
            </>
          )
        }
      />
    </div>
  );
}