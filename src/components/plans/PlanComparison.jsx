import React from "react";
import { Check, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { COMPARISON, PLANS, UI, pick } from "@/lib/plans";

function Cell({ value, lang }) {
  if (value === "✓") return <Check className="h-4 w-4 text-primary mx-auto" />;
  if (value === "—") return <Minus className="h-4 w-4 text-muted-foreground/40 mx-auto" />;
  return <span className="text-sm text-foreground">{pick(value, lang)}</span>;
}

export default function PlanComparison({ lang }) {
  return (
    <Card className="p-0 border-border overflow-hidden">
      <div className="px-6 py-4 border-b border-border">
        <h2 className="font-display font-semibold text-foreground">{pick(UI.comparison, lang)}</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="bg-muted/50">
              <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-start min-w-[220px]">
                {pick(UI.feature, lang)}
              </th>
              {PLANS.map((p) => (
                <th key={p.id} className="px-4 py-3 text-xs font-semibold text-foreground text-center min-w-[130px]">
                  {pick(p.name, lang)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((row, i) => (
              <tr key={i} className="border-t border-border/70">
                <td className="px-4 py-2.5 text-sm text-muted-foreground text-start">{pick(row.label, lang)}</td>
                <td className="px-4 py-2.5 text-center">
                  <Cell value={row.starter} lang={lang} />
                </td>
                <td className="px-4 py-2.5 text-center">
                  <Cell value={row.professional} lang={lang} />
                </td>
                <td className="px-4 py-2.5 text-center">
                  <Cell value={row.enterprise} lang={lang} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}