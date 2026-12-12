import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Check, CheckCircle2 } from "lucide-react";
import NumCell from "./NumCell";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { monthName } from "@/lib/auditUi";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";

const HEAD = "text-xs font-medium text-muted-foreground px-2.5 py-2 whitespace-nowrap";
const CELL = "px-2.5 py-2 whitespace-nowrap text-end align-top";

const DECIMALS = { money: 2, count: 0 };

const totalOf = (row) => {
  if (row.kind === "status") return row.cells.filter((cell) => cell.status === false).length;
  if (row.kind === "docs") return row.cells.filter((cell) => (cell.missing || []).length).length;
  const values = row.cells.map((cell) => cell.value).filter((value) => value !== null && value !== undefined);
  return values.length ? values.reduce((sum, value) => sum + Number(value), 0) : null;
};

function StatusCell({ cell, lang }) {
  if (cell.status === null || cell.status === undefined) {
    return <span className="text-muted-foreground/50">—</span>;
  }
  const target = cell.findingDocId || cell.docId;
  const body = cell.status ? (
    <span className="inline-flex items-center gap-1 text-traffic-green">
      <CheckCircle2 className="h-3.5 w-3.5" />
      <span className="text-[11px]">{rt(lang, "rep.sgk.ok")}</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-traffic-amber">
      <AlertTriangle className="h-3.5 w-3.5" />
      <span className="text-[11px]">{rt(lang, "rep.sgk.diff")}</span>
    </span>
  );
  if (!target) return body;
  return (
    <Link to={`/declarations/${target}`} className="hover:underline">
      {body}
    </Link>
  );
}

function DocsCell({ cell, lang }) {
  const missing = cell.missing || [];
  if (!missing.length) {
    return (
      <span className="inline-flex items-center gap-1 text-traffic-green">
        <Check className="h-3.5 w-3.5" />
        <span className="text-[11px]">{rt(lang, "rep.sgk.complete")}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap justify-end gap-1">
      {missing.map((code) => {
        const label = `${shortType(code)} ${rt(lang, "rep.sgk.absent")}`;
        const chip = (
          <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-medium text-destructive">
            {label}
          </span>
        );
        return cell.docId ? (
          <Link key={code} to={`/declarations/${cell.docId}`} className="hover:opacity-80">
            {chip}
          </Link>
        ) : (
          <span key={code}>{chip}</span>
        );
      })}
    </span>
  );
}

export default function SgkMatrix({ title, subtitle, year, lang, columns = [], rows = [] }) {
  return (
    <Card className="border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-secondary/30">
        <h2 className="font-display font-semibold text-sm text-foreground">
          {title}
          {year ? (
            <>
              {" "}
              · <span className="digits">{year}</span>
            </>
          ) : null}
        </h2>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[1080px]">
          <thead>
            <tr className="border-b border-border bg-secondary/10">
              <th className={cn(HEAD, "sticky start-0 z-10 bg-secondary/10 text-start min-w-56")}>
                {rt(lang, "rep.row")}
              </th>
              {columns.map((column) => (
                <th key={column.key} className={cn(HEAD, "text-end")} title={monthName(column.key, lang)}>
                  {String(column.key).padStart(2, "0")}
                </th>
              ))}
              <th className={cn(HEAD, "text-end font-semibold")}>{rt(lang, "rep.total")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const previous = index > 0 ? rows[index - 1] : null;
              const total = totalOf(row);
              return (
                <React.Fragment key={row.key}>
                  {row.group !== previous?.group && (
                    <tr className="border-t border-border bg-secondary/20">
                      <td
                        colSpan={columns.length + 2}
                        className="sticky start-0 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {rt(lang, `rep.sgk.g.${row.group}`)}
                      </td>
                    </tr>
                  )}
                  <tr className="border-b border-border/60 last:border-0 hover:bg-secondary/20">
                    <td className="sticky start-0 z-10 bg-card px-2.5 py-2 text-xs text-foreground min-w-56">
                      {rt(lang, `rep.k.${row.key}`)}
                    </td>
                    {columns.map((column, monthIndex) => {
                      const cell = row.cells[monthIndex] || {};
                      return (
                        <td key={`${row.key}-${column.key}`} className={cn(CELL, row.strong && "font-medium")}>
                          {row.kind === "status" ? (
                            <StatusCell cell={cell} lang={lang} />
                          ) : row.kind === "docs" ? (
                            <DocsCell cell={cell} lang={lang} />
                          ) : (
                            <>
                              <NumCell value={cell.value} docId={cell.docId} decimals={DECIMALS[row.kind] ?? 2} />
                              {(cell.detail || []).length > 0 && (
                                <span className="mt-0.5 block text-[10px] text-muted-foreground">
                                  {cell.detail
                                    .map((entry) => `${entry.kanun}: ${formatNumber(entry.value, 2)}`)
                                    .join(" · ")}
                                </span>
                              )}
                            </>
                          )}
                        </td>
                      );
                    })}
                    <td className={cn(CELL, "bg-secondary/30 font-semibold text-foreground")}>
                      {row.kind === "status" ? (
                        total > 0 ? (
                          <span className="text-traffic-amber text-[11px]">
                            {total} {rt(lang, "rep.sgk.diff")}
                          </span>
                        ) : (
                          <CheckCircle2 className="ms-auto h-3.5 w-3.5 text-traffic-green" />
                        )
                      ) : row.kind === "docs" ? (
                        total > 0 ? (
                          <span className="text-destructive text-[11px] digits">{total}</span>
                        ) : (
                          <Check className="ms-auto h-3.5 w-3.5 text-traffic-green" />
                        )
                      ) : (
                        <NumCell value={total} decimals={DECIMALS[row.kind] ?? 2} />
                      )}
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}