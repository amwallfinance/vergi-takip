import React from "react";
import { Link } from "react-router-dom";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATE_DOT = { paid: "bg-traffic-green", late: "bg-destructive", unpaid: "bg-muted-foreground/40" };
const GROUPS = [
  { key: "gib", label: "rep.state.gib" },
  { key: "sgk", label: "rep.state.sgk" },
];
const COLS = 15;

function Cell({ cell, lang }) {
  if (!cell) return <span className="text-muted-foreground/50">—</span>;
  const text = formatNumber(cell.value);
  return (
    <span className="block">
      <span className="inline-flex items-center gap-1">
        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATE_DOT[cell.state] || STATE_DOT.unpaid)} />
        {cell.docId ? (
          <Link to={`/declarations/${cell.docId}`} className="digits text-primary hover:underline">
            {text}
          </Link>
        ) : (
          <span className="digits">{text}</span>
        )}
      </span>
      {cell.source === "calc" && (
        <span className="mt-0.5 block text-[9px] text-traffic-amber">{rt(lang, "rep.state.calc")}</span>
      )}
    </span>
  );
}

function FooterRow({ label, cells, total, average, tone }) {
  return (
    <tr className={cn("border-t border-border", tone === "primary" && "border-t-2 bg-primary/5")}>
      <td className={cn("sticky start-0 z-10 px-3 py-2 text-xs font-semibold", tone === "primary" ? "bg-primary/5" : "bg-muted/30")}>
        {label}
      </td>
      {cells.map((value, index) => (
        <td key={index} className="px-2 py-2 text-end text-xs font-medium digits whitespace-nowrap">
          {value ? formatNumber(value) : <span className="text-muted-foreground/50">—</span>}
        </td>
      ))}
      <td className={cn("px-3 py-2 text-end text-xs font-semibold digits", tone === "primary" ? "text-primary" : "")}>
        {formatNumber(total)}
      </td>
      <td className="px-3 py-2 text-end text-xs digits text-muted-foreground">
        {average === null || average === undefined ? "—" : formatNumber(average)}
      </td>
    </tr>
  );
}

export default function StateCostTable({ matrix, lang, kdvIncluded }) {
  const months = Array.from({ length: 12 }, (_, index) => monthName(index + 1, lang).slice(0, 3));

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 text-xs text-muted-foreground">
            <th className="sticky start-0 z-10 min-w-56 bg-muted/50 px-3 py-2 text-start font-medium">{rt(lang, "rep.row")}</th>
            {months.map((month) => (
              <th key={month} className="px-2 py-2 text-end font-medium whitespace-nowrap">{month}</th>
            ))}
            <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.total")}</th>
            <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.cost.average")}</th>
          </tr>
        </thead>
        <tbody>
          {GROUPS.map((group) => (
            <React.Fragment key={group.key}>
              <tr className="border-t border-border bg-muted/20">
                <td colSpan={COLS} className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {rt(lang, group.label)}
                </td>
              </tr>
              {matrix.rows
                .filter((row) => row.group === group.key)
                .map((row) => {
                  const excluded = row.kdv && !kdvIncluded;
                  return (
                    <tr key={row.key} className={cn("border-t border-border", excluded && "opacity-50")}>
                      <td className="sticky start-0 z-10 bg-card px-3 py-2 text-xs text-foreground">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate">{rt(lang, `rep.state.${row.key}`)}</span>
                          {excluded && (
                            <span className="rounded bg-muted px-1 py-0.5 text-[9px] text-muted-foreground">
                              {rt(lang, "rep.state.excluded")}
                            </span>
                          )}
                        </span>
                      </td>
                      {row.cells.map((cell, index) => (
                        <td key={`${row.key}-${index}`} className="px-2 py-2 text-end text-xs whitespace-nowrap">
                          <Cell cell={cell} lang={lang} />
                        </td>
                      ))}
                      <td className="px-3 py-2 text-end text-xs font-medium digits">{formatNumber(row.total)}</td>
                      <td className="px-3 py-2 text-end text-xs digits text-muted-foreground">
                        {row.average === null ? "—" : formatNumber(row.average)}
                      </td>
                    </tr>
                  );
                })}
            </React.Fragment>
          ))}
          <FooterRow
            label={rt(lang, "rep.state.total")}
            cells={matrix.monthlyTotal}
            total={matrix.totals.total}
            average={matrix.totals.average}
            tone="primary"
          />
          <FooterRow label={rt(lang, "rep.state.paid")} cells={matrix.monthlyPaid} total={matrix.totals.paid} average={null} />
          <FooterRow
            label={rt(lang, "rep.state.remaining")}
            cells={matrix.monthlyRemaining}
            total={matrix.totals.remaining}
            average={null}
          />
        </tbody>
      </table>
    </div>
  );
}