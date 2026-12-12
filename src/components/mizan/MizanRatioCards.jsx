import React from "react";
import { formatNumber, formatPercent } from "@/lib/format";
import { mt } from "@/lib/mizanUi";

const CARDS = [
  { key: "currentRatio", label: "ratios.current", kind: "ratio" },
  { key: "liquidity", label: "ratios.liquidity", kind: "ratio" },
  { key: "debtEquity", label: "ratios.debtEquity", kind: "ratio" },
  { key: "grossMargin", label: "ratios.grossMargin", kind: "percent" },
  { key: "opexRatio", label: "ratios.opex", kind: "percent" },
  { key: "cashAssets", label: "ratios.cash", kind: "percent" },
  { key: "partnerDebtEquity", label: "ratios.partnerDebt", kind: "ratio" },
  { key: "advancesSales", label: "ratios.advances", kind: "percent" },
];

export default function MizanRatioCards({ ratios = {}, lang }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {CARDS.map((card) => {
        const value = ratios[card.key];
        return (
          <div key={card.key} className="rounded-xl border border-border bg-card p-3">
            <div className="text-[11px] leading-tight text-muted-foreground">{mt(lang, card.label)}</div>
            <div className="mt-1 text-base font-semibold text-foreground digits">
              {value === null || value === undefined
                ? "—"
                : card.kind === "percent"
                ? formatPercent(value, 1)
                : formatNumber(value, 2)}
            </div>
          </div>
        );
      })}
    </div>
  );
}