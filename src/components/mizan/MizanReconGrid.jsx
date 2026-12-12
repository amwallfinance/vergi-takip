import React from "react";
import { mt } from "@/lib/mizanUi";
import { monthName } from "@/lib/taxTypes";
import { cn } from "@/lib/utils";

const DOT = {
  ok: "bg-traffic-green",
  diff: "bg-destructive",
};

// 12 month status grid of the reconciliation: one row per rule, one column per
// month. Clicking a cell opens that month.
export default function MizanReconGrid({ rows = [], lang, month, onMonth }) {
  if (!rows.length) return null;
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 text-xs text-muted-foreground">
            <th className="px-3 py-2 text-start font-medium min-w-56">{mt(lang, "recon.grid")}</th>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => (
              <th
                key={item}
                className={cn("px-1 py-2 text-center font-medium whitespace-nowrap", month === item && "text-foreground")}
              >
                {monthName(item, lang).slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.code} className="border-t border-border">
              <td className="px-3 py-2 text-xs text-foreground">
                <span className="me-1.5 font-medium text-muted-foreground" dir="ltr">
                  {row.code}
                </span>
                {row.title_tr}
              </td>
              {row.cells.map((cell) => (
                <td key={`${row.code}-${cell.month}`} className="px-1 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => onMonth(cell.month)}
                    title={cell.status === "diff" ? `${cell.month}: ${cell.difference}` : ""}
                    className={cn(
                      "inline-flex h-5 w-5 items-center justify-center rounded-full border",
                      month === cell.month ? "border-foreground/40" : "border-transparent"
                    )}
                  >
                    {cell.status ? (
                      <span className={cn("h-2.5 w-2.5 rounded-full", DOT[cell.status])} />
                    ) : (
                      <span className="text-[11px] text-muted-foreground">–</span>
                    )}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}