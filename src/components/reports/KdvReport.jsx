import React from "react";
import { ArrowDownLeft, ArrowUpRight, ReceiptText, RotateCcw } from "lucide-react";
import MetricCard from "@/components/forecast/MetricCard";
import MonthMatrixTable from "./MonthMatrixTable";
import { rt } from "@/lib/reportsUi";
import { st } from "@/lib/reportTabsUi";
import { formatCurrency } from "@/lib/format";

export default function KdvReport({ rows, totals, lang, filename }) {
  const metrics = [
    { key: "salesNet", label: rt(lang, "sales"), kind: "currency", total: totals.salesNet },
    { key: "kdvOutput", label: rt(lang, "kdv_output"), kind: "currency", total: totals.kdvOutput },
    { key: "purchaseNet", label: st(lang, "purchases"), kind: "currency", total: totals.purchaseNet },
    { key: "kdvInput", label: rt(lang, "kdv_input"), kind: "currency", total: totals.kdvInput },
    {
      key: "kdvPayable",
      label: rt(lang, "kdv_payable"),
      kind: "currency",
      total: totals.kdvPayable,
      strong: true,
    },
    { key: "kdvCarry", label: st(lang, "carry"), kind: "currency", total: totals.kdvCarry },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label={rt(lang, "kdv_output")}
          value={formatCurrency(totals.kdvOutput, 0)}
          hint={rt(lang, "estimate_note")}
          tone="primary"
          icon={ArrowUpRight}
        />
        <MetricCard
          label={rt(lang, "kdv_input")}
          value={formatCurrency(totals.kdvInput, 0)}
          hint={rt(lang, "estimate_note")}
          tone="green"
          icon={ArrowDownLeft}
        />
        <MetricCard
          label={rt(lang, "kdv_year")}
          value={formatCurrency(totals.kdvPayable, 0)}
          hint={rt(lang, "gov_total_note")}
          tone="red"
          icon={ReceiptText}
        />
        <MetricCard
          label={st(lang, "carry")}
          value={formatCurrency(totals.kdvCarry, 0)}
          hint={rt(lang, "estimate_note")}
          tone="default"
          icon={RotateCcw}
        />
      </div>

      <MonthMatrixTable
        title={st(lang, "kdv_title")}
        subtitle={st(lang, "kdv_sub")}
        lang={lang}
        metrics={metrics}
        data={rows}
        filename={filename}
        exportLabel={st(lang, "export_section")}
      />
    </div>
  );
}