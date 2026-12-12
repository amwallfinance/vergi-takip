import React from "react";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { downloadSectionCsv } from "@/lib/reportSections";

const HEAD = "text-xs font-medium text-muted-foreground px-3 py-2 whitespace-nowrap";
const CELL = "px-3 py-2 digits whitespace-nowrap text-end";

export default function SectionTable({ title, subtitle, columns, rows, footer, filename, exportLabel }) {
  const cellClass = (column) => cn(CELL, column.align === "start" && "text-start font-medium text-foreground");

  return (
    <Card className="border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-secondary/30 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-sm text-foreground">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {filename && (
          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            data-pdf-ignore
            onClick={() => downloadSectionCsv({ filename, columns, rows, footer })}
          >
            <Download className="h-3.5 w-3.5" />
            {exportLabel}
          </Button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/10">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(HEAD, column.align === "start" ? "text-start" : "text-end")}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row.month ?? row.quarter ?? index}
                className="border-b border-border/60 last:border-0 hover:bg-secondary/20"
              >
                {columns.map((column) => (
                  <td key={column.key} className={cellClass(column)}>
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer && (
            <tfoot>
              <tr className="border-t-2 border-border bg-secondary/40">
                {columns.map((column) => (
                  <td key={column.key} className={cn(cellClass(column), "font-semibold text-foreground")}>
                    {column.render ? column.render(footer) : footer[column.key]}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </Card>
  );
}