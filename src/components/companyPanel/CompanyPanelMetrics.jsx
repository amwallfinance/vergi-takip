import React from "react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency } from "@/lib/format";

export default function CompanyPanelMetrics({ metrics }) {
  const { t } = useLang();

  const items = [
    { key: "sales", label: t("panel.sales"), value: formatCurrency(metrics.sales, 0) },
    { key: "vat", label: t("panel.vat"), value: formatCurrency(metrics.vat, 0) },
    { key: "remaining", label: t("panel.remaining"), value: formatCurrency(metrics.remaining_due, 0) },
    { key: "docs", label: t("panel.documents"), value: metrics.doc_count },
    { key: "tasks", label: t("panel.tasks"), value: metrics.open_tasks },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
      {items.map((item) => (
        <Card key={item.key} className="p-4 border-border">
          <div className="text-xs text-muted-foreground">{item.label}</div>
          <div className="mt-1.5 font-display font-bold text-foreground digits" style={{ fontSize: "clamp(1.1rem, 1.6vw, 1.35rem)" }}>
            {item.value}
          </div>
        </Card>
      ))}
    </div>
  );
}