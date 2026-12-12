import React from "react";
import { CalendarX, CheckCircle2, Clock, FileText } from "lucide-react";
import MetricCard from "@/components/forecast/MetricCard";
import MonthMatrixTable from "./MonthMatrixTable";
import { rt } from "@/lib/reportsUi";
import { st } from "@/lib/reportTabsUi";
import { documentMonths } from "@/lib/reportSections";
import { formatNumber } from "@/lib/format";

export default function DocumentsReport({ documents, year, lang, filename }) {
  const months = documentMonths(documents, year);
  const totals = months.reduce(
    (acc, m) => ({
      total: acc.total + m.total,
      confirmed: acc.confirmed + m.confirmed,
      review: acc.review + m.review,
      sales: acc.sales + m.sales,
      purchase: acc.purchase + m.purchase,
      payroll: acc.payroll + m.payroll,
      rent: acc.rent + m.rent,
      declarations: acc.declarations + m.declarations,
      other: acc.other + m.other,
    }),
    { total: 0, confirmed: 0, review: 0, sales: 0, purchase: 0, payroll: 0, rent: 0, declarations: 0, other: 0 }
  );
  const emptyMonths = months.filter((m) => m.total === 0).length;

  const metrics = [
    { key: "total", label: rt(lang, "docs"), kind: "number", total: totals.total, strong: true },
    { key: "confirmed", label: rt(lang, "confirmed"), kind: "number", total: totals.confirmed },
    { key: "review", label: st(lang, "review_docs"), kind: "number", total: totals.review },
    { key: "sales", label: st(lang, "sales_docs"), kind: "number", total: totals.sales },
    { key: "purchase", label: st(lang, "purchase_docs"), kind: "number", total: totals.purchase },
    { key: "payroll", label: st(lang, "payroll_docs"), kind: "number", total: totals.payroll },
    { key: "rent", label: st(lang, "rent_docs"), kind: "number", total: totals.rent },
    { key: "declarations", label: st(lang, "declarations"), kind: "number", total: totals.declarations },
    { key: "other", label: st(lang, "other_docs"), kind: "number", total: totals.other },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label={st(lang, "total_docs")}
          value={formatNumber(totals.total, 0)}
          hint={st(lang, "docs_sub")}
          tone="primary"
          icon={FileText}
        />
        <MetricCard
          label={rt(lang, "confirmed")}
          value={formatNumber(totals.confirmed, 0)}
          hint={rt(lang, "estimate_note")}
          tone="green"
          icon={CheckCircle2}
        />
        <MetricCard
          label={st(lang, "review_docs")}
          value={formatNumber(totals.review, 0)}
          hint={rt(lang, "no_data_hint")}
          tone="amber"
          icon={Clock}
        />
        <MetricCard
          label={st(lang, "months_empty")}
          value={`${emptyMonths} / 12`}
          hint={rt(lang, "no_data_hint")}
          tone="red"
          icon={CalendarX}
        />
      </div>

      <MonthMatrixTable
        title={st(lang, "docs_title")}
        subtitle={st(lang, "docs_sub")}
        year={year}
        lang={lang}
        metrics={metrics}
        data={months}
        filename={filename}
        exportLabel={st(lang, "export_section")}
      />
    </div>
  );
}