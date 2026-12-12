import React from "react";
import NumCell from "./NumCell";
import { formatNumber } from "@/lib/format";

// Month / quarter / year matrix used by most reports: one row per figure, one
// column per period, a total column on the right.
export default function MatrixTable({ columns = [], rows = [], labelOf, columnLabel, decimals = 2, showTotal = true }) {
  const totalOf = (row) => {
    const values = row.cells.map((cell) => cell?.value).filter((v) => v !== null && v !== undefined);
    return values.length ? values.reduce((sum, v) => sum + Number(v), 0) : null;
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 text-xs text-muted-foreground">
            <th className="sticky start-0 z-10 bg-muted/50 px-3 py-2 text-start font-medium min-w-48">
              {labelOf("__row") || ""}
            </th>
            {columns.map((column) => (
              <th key={column.key} className="px-2 py-2 text-end font-medium whitespace-nowrap">
                {columnLabel ? columnLabel(column) : column.label}
              </th>
            ))}
            {showTotal && <th className="px-3 py-2 text-end font-medium whitespace-nowrap">Σ</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-border">
              <td className="sticky start-0 z-10 bg-card px-3 py-2 text-xs text-foreground min-w-48">{labelOf(row.key)}</td>
              {row.cells.map((cell, index) => (
                <td key={`${row.key}-${index}`} className="px-2 py-2 text-end text-xs whitespace-nowrap">
                  <NumCell value={cell?.value} docId={cell?.docId} decimals={row.decimals ?? decimals} />
                </td>
              ))}
              {showTotal && (
                <td className="px-3 py-2 text-end text-xs font-medium whitespace-nowrap">
                  {row.noTotal || totalOf(row) === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <span className="digits">{formatNumber(totalOf(row), decimals)}</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}