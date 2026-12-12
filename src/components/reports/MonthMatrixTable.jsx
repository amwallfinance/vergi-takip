import React from "react";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { monthName } from "@/lib/auditUi";
import { st } from "@/lib/reportTabsUi";
import { formatCurrency, formatNumber } from "@/lib/format";
import { downloadSectionCsv } from "@/lib/reportSections";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const HEAD = "text-xs font-medium text-muted-foreground px-2.5 py-2 whitespace-nowrap";
const CELL = "px-2.5 py-2 digits whitespace-nowrap text-end";

const pad = (month) => String(month).padStart(2, "0");

// Monthly report table with the months as columns and one row per indicator.
// metrics: [{ key, label, kind: "currency" | "number", strong, total, render(value, row) }]
export default function MonthMatrixTable({
  title,
  subtitle,
  note,
  year,
  lang,
  metrics = [],
  data = [],
  filename,
  exportLabel,
  actions,
}) {
  const monthRow = (month) => data.find((row) => Number(row.month) === month);

  const totalFor = (metric) => {
    if (metric.total !== undefined) return metric.total;
    return MONTHS.reduce((sum, month) => {
      const n = Number(monthRow(month)?.[metric.key]);
      return sum + (Number.isFinite(n) ? n : 0);
    }, 0);
  };

  const show = (metric, value, row) => {
    if (value === undefined || value === null || value === "") return "—";
    if (metric.render) return metric.render(value, row);
    return metric.kind === "currency" ? formatCurrency(value, 0) : formatNumber(value, 0);
  };

  const exportColumns = [
    { key: "label", label: st(lang, "field_label"), value: (r) => r.label },
    ...MONTHS.map((month) => ({
      key: `m${month}`,
      label: monthName(lang, month),
      value: (r) => r[`m${month}`] ?? "",
    })),
    { key: "total", label: st(lang, "year_total"), value: (r) => r.total ?? "" },
  ];

  const exportRows = metrics.map((metric) => ({
    label: metric.label,
    ...MONTHS.reduce((acc, month) => ({ ...acc, [`m${month}`]: monthRow(month)?.[metric.key] ?? "" }), {}),
    total: totalFor(metric),
  }));

  return (
    <Card className="border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-secondary/30 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-sm text-foreground">
            {title}
            {year ? <> · <span className="digits">{year}</span></> : null}
          </h2>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {(actions || filename) && (
          <div className="flex shrink-0 items-center gap-2" data-pdf-ignore>
            {actions}
            {filename && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadSectionCsv({ filename, columns: exportColumns, rows: exportRows })
                }
              >
                <Download className="h-3.5 w-3.5" />
                {exportLabel}
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[1020px]">
          <thead>
            <tr className="border-b border-border bg-secondary/10">
              <th className={cn(HEAD, "text-start")}>{st(lang, "field_label")}</th>
              {MONTHS.map((month) => (
                <th key={month} className={cn(HEAD, "text-end")} title={monthName(lang, month)}>
                  {pad(month)}
                </th>
              ))}
              <th className={cn(HEAD, "text-end font-semibold")}>{st(lang, "year_total")}</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((metric) => {
              const total = totalFor(metric);
              return (
                <tr key={metric.key} className="border-b border-border/60 last:border-0 hover:bg-secondary/20">
                  <td className="px-2.5 py-2 font-medium text-foreground whitespace-nowrap">{metric.label}</td>
                  {MONTHS.map((month) => {
                    const row = monthRow(month);
                    return (
                      <td key={month} className={cn(CELL, metric.strong && "font-medium text-foreground")}>
                        {show(metric, row?.[metric.key], row)}
                      </td>
                    );
                  })}
                  <td
                    className={cn(
                      CELL,
                      "bg-secondary/30 font-semibold text-foreground",
                      metric.total === "" && "text-muted-foreground"
                    )}
                  >
                    {show(metric, total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {note && (
        <div className="px-4 py-2 border-t border-border text-[11px] text-muted-foreground">{note}</div>
      )}
    </Card>
  );
}