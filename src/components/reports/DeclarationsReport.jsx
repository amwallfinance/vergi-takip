import React from "react";
import { FileText, ReceiptText, Wallet } from "lucide-react";
import MetricCard from "@/components/forecast/MetricCard";
import { Card } from "@/components/ui/card";
import MonthMatrixTable from "@/components/reports/MonthMatrixTable";
import { useLang } from "@/lib/LanguageContext";
import { at } from "@/lib/auditUi";
import { lt } from "@/lib/reportLedgerUi";
import { declarationMonthlyRows, declarationTotals } from "@/lib/reportLedger";
import { formatCurrency } from "@/lib/format";

export default function DeclarationsReport({ documents, year, lang, filename }) {
  const { t } = useLang();
  const { types, rows } = declarationMonthlyRows({ documents, year });
  const totals = declarationTotals(rows, types);

  const metrics = [
    { key: "count", label: lt(lang, "count"), kind: "number", total: totals.count },
    ...types.map((type) => ({
      key: type,
      label: t(`doc.types.${type}`),
      kind: "currency",
      total: totals[type] || 0,
    })),
    {
      key: "total",
      label: lt(lang, "declared_total"),
      kind: "currency",
      total: totals.total || 0,
      strong: true,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label={lt(lang, "declared_total")}
          value={formatCurrency(totals.total, 0)}
          tone="primary"
          icon={ReceiptText}
        />
        <MetricCard
          label={lt(lang, "declarations_count")}
          value={String(totals.count)}
          tone="green"
          icon={FileText}
        />
        <MetricCard
          label={at(lang, "year")}
          value={String(year)}
          tone="default"
          icon={Wallet}
        />
      </div>

      {totals.count === 0 ? (
        <Card className="p-10 text-center border-border">
          <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium text-foreground">{lt(lang, "no_declarations")}</p>
          <p className="text-sm text-muted-foreground mt-1">{lt(lang, "decl_sub")}</p>
        </Card>
      ) : (
        <MonthMatrixTable
          title={lt(lang, "decl_title")}
          subtitle={lt(lang, "decl_sub")}
          year={year}
          lang={lang}
          metrics={metrics}
          data={rows}
          filename={filename}
          exportLabel="CSV"
        />
      )}
    </div>
  );
}