import React from "react";
import MonthMatrixTable from "@/components/reports/MonthMatrixTable";
import { rt } from "@/lib/reportsUi";
import { st } from "@/lib/reportTabsUi";

// Year overview: one row per indicator, the twelve months as columns.
export default function MonthlyTable({ rows, lang, year }) {
  const hasData = rows.some((row) => row.docs > 0);

  const metrics = [
    { key: "docs", label: rt(lang, "docs"), kind: "number" },
    { key: "confirmed", label: rt(lang, "confirmed"), kind: "number" },
    { key: "salesNet", label: rt(lang, "sales"), kind: "currency" },
    { key: "kdvOutput", label: rt(lang, "kdv_output"), kind: "currency" },
    { key: "kdvInput", label: rt(lang, "kdv_input"), kind: "currency" },
    { key: "kdvPayable", label: rt(lang, "kdv_payable"), kind: "currency", strong: true },
    { key: "stopaj", label: rt(lang, "stopaj"), kind: "currency" },
    { key: "total", label: rt(lang, "total"), kind: "currency", strong: true },
    { key: "payrollCost", label: rt(lang, "payroll_cost"), kind: "currency" },
    { key: "payrollSgk", label: st(lang, "sgk_total"), kind: "currency" },
    { key: "governmentTotal", label: rt(lang, "gov_total"), kind: "currency", strong: true },
  ];

  return (
    <div className="space-y-2">
      <MonthMatrixTable
        title={rt(lang, "monthly_breakdown")}
        year={year}
        lang={lang}
        metrics={metrics}
        data={rows}
        note={rt(lang, "gov_total_note")}
      />
      {!hasData && (
        <p className="text-xs text-muted-foreground px-1">{rt(lang, "no_data_hint")}</p>
      )}
    </div>
  );
}