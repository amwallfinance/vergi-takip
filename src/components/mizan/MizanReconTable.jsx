import React from "react";
import { Link } from "react-router-dom";
import { formatNumber } from "@/lib/format";
import { mt } from "@/lib/mizanUi";
import { cn } from "@/lib/utils";

const TONE = {
  ok: "text-traffic-green",
  diff: "text-destructive",
};

// One month of the Mizan ↔ Beyanname reconciliation: mizan value, declaration
// value, difference, status, and the link to both source documents.
export default function MizanReconTable({ rows = [], lang, mizanDocId }) {
  if (!rows.length) {
    return <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">{mt(lang, "recon.empty")}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 text-xs text-muted-foreground">
            <th className="px-3 py-2 text-start font-medium min-w-56">{mt(lang, "recon.rule")}</th>
            <th className="px-2 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "recon.mizan")}</th>
            <th className="px-2 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "recon.decl")}</th>
            <th className="px-2 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "recon.diff")}</th>
            <th className="px-3 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "recon.status")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const declDocId = (row.declDocIds || [])[0] || null;
            const statusLabel =
              row.status === "ok" ? mt(lang, "recon.ok") : row.status === "diff" ? mt(lang, "recon.diffStatus") : mt(lang, "recon.missing");
            return (
              <tr key={row.code} className="border-t border-border">
                <td className="px-3 py-2 text-xs text-foreground">
                  <span className="me-1.5 font-medium text-muted-foreground" dir="ltr">
                    {row.code}
                  </span>
                  {row.title_tr}
                </td>
                <td className="px-2 py-2 text-end text-xs digits whitespace-nowrap">
                  {row.mizanValue === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : mizanDocId ? (
                    <Link to={`/declarations/${mizanDocId}`} className="text-primary hover:underline">
                      {formatNumber(row.mizanValue)}
                    </Link>
                  ) : (
                    formatNumber(row.mizanValue)
                  )}
                </td>
                <td className="px-2 py-2 text-end text-xs digits whitespace-nowrap">
                  {row.declValue === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : declDocId ? (
                    <Link to={`/declarations/${declDocId}`} className="text-primary hover:underline">
                      {formatNumber(row.declValue)}
                    </Link>
                  ) : (
                    formatNumber(row.declValue)
                  )}
                </td>
                <td className={cn("px-2 py-2 text-end text-xs digits whitespace-nowrap", row.status === "diff" ? "text-destructive" : "text-muted-foreground")}>
                  {row.difference === null ? "—" : formatNumber(row.difference)}
                </td>
                <td className="px-3 py-2 text-end text-xs whitespace-nowrap">
                  <span className={cn("font-medium", row.status ? TONE[row.status] : "text-muted-foreground")}>{statusLabel}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}