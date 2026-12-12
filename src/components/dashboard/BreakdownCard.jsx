import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/LanguageContext";
import { formatNumber } from "@/lib/format";

const BAR_TONE = [
  "bg-primary",
  "bg-primary/80",
  "bg-primary/65",
  "bg-primary/50",
  "bg-primary/35",
  "bg-primary/25",
];

export default function BreakdownCard({ rows, total }) {
  const { t } = useLang();
  const max = rows.reduce((m, r) => Math.max(m, r.count), 0);

  return (
    <Card className="h-full border-border p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">{t("dashboard.by_type")}</h3>
        <span className="digits text-xs text-muted-foreground">{formatNumber(total, 0)}</span>
      </div>

      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{t("dashboard.no_data")}</p>
      ) : (
        <div className="mt-5 space-y-3.5">
          {rows.map((row, i) => (
            <div key={row.type}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                <span className="truncate text-foreground">{t(`doc.types.${row.type}`)}</span>
                <span className="digits shrink-0 text-muted-foreground">{formatNumber(row.count, 0)}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-500", BAR_TONE[i % BAR_TONE.length])}
                  style={{ width: max ? `${(row.count / max) * 100}%` : "0%" }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}