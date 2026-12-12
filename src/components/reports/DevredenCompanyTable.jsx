import React from "react";
import { Link } from "react-router-dom";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

// "All companies" view of the KPI: the latest period of each company, sorted by
// the carried-forward balance, highest first.
export default function DevredenCompanyTable({ rows, lang }) {
  const list = rows
    .filter((row) => row.kpi)
    .sort((a, b) => b.kpi.devreden - a.kpi.devreden);

  if (!list.length) {
    return (
      <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
        {rt(lang, "rep.dv.none")}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 text-xs text-muted-foreground">
            <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.company")}</th>
            <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.dv.latestPeriod")}</th>
            <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.dv.latest")}</th>
            <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.dv.change")}</th>
            <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.dv.continuity")}</th>
          </tr>
        </thead>
        <tbody>
          {list.map(({ company, kpi }) => {
            const { latest, mode, devreden, payable, change, changePct, continuity } = kpi;
            return (
              <tr key={company.id} className="border-t border-border">
                <td className="px-3 py-2 text-xs text-foreground">{company.name}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">
                  {monthName(latest.month, lang)} {latest.year}
                  <span className="ms-1">· {rt(lang, latest.source === "slip" ? "rep.dv.srcSlip" : "rep.dv.srcDecl")}</span>
                </td>
                <td className="px-3 py-2 text-end text-xs whitespace-nowrap">
                  <span className={cn("digits font-medium", mode === "payable" && "text-destructive")}>
                    {formatNumber(mode === "payable" ? payable : devreden)}
                  </span>
                  {mode === "payable" && (
                    <span className="ms-1 text-[10px] text-destructive">{rt(lang, "rep.dv.payable")}</span>
                  )}
                </td>
                <td
                  className={cn(
                    "px-3 py-2 text-end text-xs whitespace-nowrap digits",
                    change === null || change === 0 ? "text-muted-foreground" : change < 0 ? "text-traffic-green" : "text-destructive"
                  )}
                >
                  {change === null ? "—" : `${change > 0 ? "+" : ""}${formatNumber(change)}`}
                  {changePct !== null && (
                    <span className="ms-1 text-[10px]">({changePct > 0 ? "+" : ""}{formatNumber(changePct, 1)}%)</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs">
                  {continuity.ok === null ? (
                    <span className="text-muted-foreground">
                      {latest.source === "slip" ? "—" : rt(lang, "rep.dv.noPrev")}
                    </span>
                  ) : continuity.ok ? (
                    <span className="text-traffic-green">{rt(lang, "rep.dv.ok")}</span>
                  ) : (
                    <Link to={`/declarations/${latest.docId}`} className="text-destructive hover:underline">
                      {rt(lang, "rep.dv.diff")} {formatNumber(continuity.diff)} TL
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}