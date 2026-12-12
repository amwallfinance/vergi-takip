import React from "react";
import { Link } from "react-router-dom";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { fmtDate } from "@/lib/reportPeriods";
import StatusPill from "./StatusPill";

// The board: one row per company (or per declaration type for a single company).
export default function BoardMatrix({ lang, columns = [], rows = [], types = null }) {
  if (types) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-6 py-3 text-start text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                {rt(lang, "rep.ov.declaration")}
              </th>
              <th className="px-4 py-3 text-start text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                {rt(lang, "rep.board.deadline")}
              </th>
              <th className="px-6 py-3 text-end text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                {rt(lang, "rep.ov.status")}
              </th>
            </tr>
          </thead>
          <tbody>
            {types.map((item) => (
              <tr key={item.column.doc_type} className="border-b border-border last:border-0">
                <td className="px-6 py-3 font-medium text-foreground">
                  {shortType(item.column.doc_type)}
                </td>
                <td className="digits px-4 py-3 text-[12px] text-muted-foreground">
                  {item.deadline ? fmtDate(item.deadline) : "–"}
                </td>
                <td className="px-6 py-3 text-end">
                  <Link to={item.doc?.id ? `/declarations/${item.doc.id}` : "/upload"}>
                    <StatusPill state={item.state} lang={lang} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="sticky start-0 z-10 min-w-[190px] bg-card px-6 py-3 text-start text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
              {rt(lang, "rep.company")}
            </th>
            {columns.map((column) => (
              <th
                key={column.id || column.doc_type}
                title={column.title_tr || column.doc_type}
                className="whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground"
              >
                {shortType(column.doc_type)}
              </th>
            ))}
            <th className="px-6 py-3 text-end text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
              {rt(lang, "rep.ov.approvedShort")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const total = row.cells.filter((cell) => cell.state !== "na").length;
            return (
              <tr key={row.company.id} className="border-b border-border last:border-0">
                <td className="sticky start-0 z-10 bg-card px-6 py-3">
                  <Link
                    to={`/companies/${row.company.id}`}
                    className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
                  >
                    {row.company.name}
                  </Link>
                  {row.company.vkn && (
                    <div className="digits text-[11px] text-muted-foreground" dir="ltr">
                      {row.company.vkn}
                    </div>
                  )}
                </td>
                {row.cells.map((cell) => (
                  <td key={`${row.company.id}-${cell.column.doc_type}`} className="px-2 py-3 text-center">
                    {cell.state === "na" ? (
                      <span className="text-[13px] text-muted-foreground/60" title={rt(lang, "rep.missing")}>
                        –
                      </span>
                    ) : (
                      <Link to={cell.doc?.id ? `/declarations/${cell.doc.id}` : "/upload"}>
                        <StatusPill state={cell.state} lang={lang} />
                      </Link>
                    )}
                  </td>
                ))}
                <td className="digits px-6 py-3 text-end text-[12px] text-muted-foreground">
                  <span className="font-semibold text-foreground">{row.approvedCount}</span> / {total}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}