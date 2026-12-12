import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

// Information only: the split of the SGK premium. Never added to the totals.
export default function StateCostSplit({ split, lang }) {
  const [open, setOpen] = useState(false);
  const months = Array.from({ length: 12 }, (_, index) => monthName(index + 1, lang).slice(0, 3));

  return (
    <div className="rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-muted-foreground"
      >
        {rt(lang, "rep.state.splitTitle")}
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 text-xs text-muted-foreground">
                <th className="min-w-56 px-3 py-2 text-start font-medium">{rt(lang, "rep.row")}</th>
                {months.map((month) => (
                  <th key={month} className="px-2 py-2 text-end font-medium whitespace-nowrap">{month}</th>
                ))}
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.total")}</th>
              </tr>
            </thead>
            <tbody>
              {split.map((row) => {
                const total = row.cells.reduce((sum, value) => sum + (Number(value) || 0), 0);
                return (
                  <tr key={row.key} className="border-t border-border">
                    <td className="px-3 py-2 text-xs text-muted-foreground">{rt(lang, `rep.state.${row.key}`)}</td>
                    {row.cells.map((value, index) => (
                      <td key={index} className="px-2 py-2 text-end text-xs digits whitespace-nowrap">
                        {value ? formatNumber(value) : <span className="text-muted-foreground/50">—</span>}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-end text-xs font-medium digits">{formatNumber(total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}