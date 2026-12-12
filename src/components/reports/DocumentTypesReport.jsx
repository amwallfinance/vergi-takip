import React from "react";
import { FileStack, Files, Landmark, Wallet } from "lucide-react";
import MetricCard from "@/components/forecast/MetricCard";
import SectionTable from "./SectionTable";
import { st } from "@/lib/reportTabsUi";
import { rt } from "@/lib/reportsUi";
import { docTypeTotals } from "@/lib/docReports";
import { translate } from "@/lib/i18n";
import { formatCurrency, formatNumber } from "@/lib/format";

export default function DocumentTypesReport({ rows, lang, filename }) {
  const totals = docTypeTotals(rows);
  const typeLabel = (row) => row.label || translate(lang, `doc.types.${row.doc_type}`);
  const footer = { label: st(lang, "year_total"), ...totals };

  const columns = [
    {
      key: "doc_type",
      label: st(lang, "col_type"),
      align: "start",
      render: (r) => (
        <span className="font-medium text-foreground whitespace-nowrap">{typeLabel(r)}</span>
      ),
      value: (r) => typeLabel(r),
    },
    {
      key: "count",
      label: st(lang, "files_count"),
      render: (r) =>
        `${formatNumber(r.count, 0)}${r.confirmed !== r.count ? ` · ${formatNumber(r.confirmed, 0)}` : ""}`,
      value: (r) => r.count,
    },
    {
      key: "net",
      label: st(lang, "net_amount"),
      render: (r) => formatCurrency(r.net, 0),
      value: (r) => formatNumber(r.net),
    },
    {
      key: "kdv",
      label: st(lang, "kdv_amount"),
      render: (r) => formatCurrency(r.kdv, 0),
      value: (r) => formatNumber(r.kdv),
    },
    {
      key: "stopaj",
      label: st(lang, "stopaj_amount"),
      render: (r) => formatCurrency(r.stopaj, 0),
      value: (r) => formatNumber(r.stopaj),
    },
    {
      key: "total",
      label: st(lang, "total_amount"),
      render: (r) => <span className="font-semibold text-foreground">{formatCurrency(r.total, 0)}</span>,
      value: (r) => formatNumber(r.total),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label={st(lang, "col_type")}
          value={String(rows.length)}
          hint={st(lang, "doc_types_sub")}
          tone="primary"
          icon={FileStack}
        />
        <MetricCard
          label={st(lang, "files_count")}
          value={String(totals.count)}
          hint={st(lang, "confirmed_files")}
          tone="green"
          icon={Files}
        />
        <MetricCard
          label={st(lang, "net_amount")}
          value={formatCurrency(totals.net, 0)}
          hint={rt(lang, "docs_note")}
          tone="default"
          icon={Wallet}
        />
        <MetricCard
          label={st(lang, "kdv_amount")}
          value={formatCurrency(totals.kdv, 0)}
          hint={rt(lang, "docs_note")}
          tone="amber"
          icon={Landmark}
        />
      </div>

      <SectionTable
        title={st(lang, "doc_types_title")}
        subtitle={st(lang, "doc_types_sub")}
        columns={columns}
        rows={rows}
        footer={footer}
        filename={filename}
        exportLabel={st(lang, "export_section")}
      />
    </div>
  );
}