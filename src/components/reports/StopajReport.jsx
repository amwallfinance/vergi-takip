import React from "react";
import { Building2, Landmark, Receipt, Wallet } from "lucide-react";
import MetricCard from "@/components/forecast/MetricCard";
import MonthMatrixTable from "./MonthMatrixTable";
import { rt } from "@/lib/reportsUi";
import { st } from "@/lib/reportTabsUi";
import { formatCurrency } from "@/lib/format";

export default function StopajReport({ rows, totals, lang, filename, contractsCount, rentSource }) {
  const metrics = [
    { key: "rentBase", label: st(lang, "rent_base"), kind: "currency", total: totals.rentBase },
    { key: "stopaj", label: rt(lang, "stopaj"), kind: "currency", total: totals.stopaj, strong: true },
    { key: "rentKdv", label: st(lang, "rent_kdv"), kind: "currency", total: totals.rentKdv },
  ];

  const sourceLabel =
    rentSource === "documents"
      ? st(lang, "source_docs")
      : rentSource === "contracts"
      ? st(lang, "source_contracts")
      : st(lang, "source_none");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label={st(lang, "rent_base")}
          value={formatCurrency(totals.rentBase, 0)}
          hint={sourceLabel}
          tone="primary"
          icon={Building2}
        />
        <MetricCard
          label={rt(lang, "stopaj_year")}
          value={formatCurrency(totals.stopaj, 0)}
          hint={rt(lang, "estimate_note")}
          tone="amber"
          icon={Landmark}
        />
        <MetricCard
          label={st(lang, "rent_kdv")}
          value={formatCurrency(totals.rentKdv, 0)}
          hint={rt(lang, "estimate_note")}
          tone="green"
          icon={Receipt}
        />
        <MetricCard
          label={st(lang, "contracts_count")}
          value={String(contractsCount || 0)}
          hint={sourceLabel}
          tone="default"
          icon={Wallet}
        />
      </div>

      <MonthMatrixTable
        title={st(lang, "stopaj_title")}
        subtitle={st(lang, "stopaj_sub")}
        lang={lang}
        metrics={metrics}
        data={rows}
        filename={filename}
        exportLabel={st(lang, "export_section")}
      />
    </div>
  );
}