import React from "react";
import { Card } from "@/components/ui/card";
import { ft } from "@/lib/forecastUi";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function ForecastBreakdown({ data }) {
  const { lang } = useLang();

  const rows = [
    { label: ft(lang, "sales"), value: data.salesNet },
    { label: ft(lang, "kdv_output"), value: data.kdvOutput },
    { label: ft(lang, "purchases"), value: data.purchaseNet },
    { label: ft(lang, "kdv_input"), value: data.kdvInput },
    { label: ft(lang, "payroll"), value: data.payrollCost },
    { label: ft(lang, "rent"), value: data.rentBase },
    { label: ft(lang, "stopaj"), value: data.rentStopaj },
    { label: ft(lang, "profit"), value: data.profit, strong: true },
    { label: ft(lang, "tax_rate"), text: formatPercent(data.taxRate, 0) },
    { label: ft(lang, "income_tax"), value: data.estimatedTax, strong: true },
    { label: ft(lang, "kdv_carry"), value: data.kdvCarry },
  ];

  return (
    <Card className="border-border overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-secondary/30">
        <h2 className="font-display font-semibold text-sm text-foreground">{ft(lang, "breakdown")}</h2>
      </div>
      <div>
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 px-5 py-2.5 border-b border-border last:border-0">
            <span className="text-sm text-muted-foreground">{row.label}</span>
            <span
              className={cn(
                "text-sm digits shrink-0",
                row.strong ? "font-semibold text-foreground" : "text-foreground",
                row.value !== undefined && row.value < 0 && "text-traffic-red"
              )}
            >
              {row.text !== undefined ? row.text : formatCurrency(row.value)}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}