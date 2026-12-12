import React, { useMemo } from "react";
import { formatNumber } from "@/lib/format";
import { mt } from "@/lib/mizanUi";
import { buildMizan, mizanIntegrity } from "@/lib/mizan";
import { useLang } from "@/lib/LanguageContext";

// The account rows read from a mizan document, shown on the review screen with
// the integrity checks of the file.
export default function MizanLinesTable({ lines = [] }) {
  const { lang } = useLang();
  const mizan = useMemo(() => buildMizan(lines), [lines]);
  const findings = useMemo(() => mizanIntegrity(mizan), [mizan]);

  if (!mizan.rows.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{mt(lang, "review.title")}</h3>
        <span className="text-[11px] text-muted-foreground digits">
          {mizan.rows.length} {mt(lang, "review.rows")} · {mizan.accounts.length} {mt(lang, "view.account")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
        <div className="rounded-lg border border-border px-2 py-1.5">
          <div className="text-muted-foreground">{mt(lang, "review.debit")}</div>
          <div className="digits font-medium text-foreground">{formatNumber(mizan.totals.borc)}</div>
        </div>
        <div className="rounded-lg border border-border px-2 py-1.5">
          <div className="text-muted-foreground">{mt(lang, "review.credit")}</div>
          <div className="digits font-medium text-foreground">{formatNumber(mizan.totals.alacak)}</div>
        </div>
        <div className="rounded-lg border border-border px-2 py-1.5">
          <div className="text-muted-foreground">Σ {mt(lang, "review.debit")} bakiye</div>
          <div className="digits font-medium text-foreground">{formatNumber(mizan.totals.borcBakiye)}</div>
        </div>
        <div className="rounded-lg border border-border px-2 py-1.5">
          <div className="text-muted-foreground">Σ {mt(lang, "review.credit")} bakiye</div>
          <div className="digits font-medium text-foreground">{formatNumber(mizan.totals.alacakBakiye)}</div>
        </div>
      </div>

      <div className="rounded-lg border border-border p-2">
        <div className="mb-1 text-[11px] font-semibold text-muted-foreground">{mt(lang, "integrity.title")}</div>
        {findings.length === 0 ? (
          <p className="text-[11px] text-traffic-green">{mt(lang, "integrity.ok")}</p>
        ) : (
          <ul className="space-y-1">
            {findings.map((finding) => (
              <li key={`${finding.code}-${finding.account || ""}-${finding.message_tr}`} className="text-[11px] text-destructive">
                <span className="font-medium" dir="ltr">
                  {finding.code}
                </span>{" "}
                {finding.message_tr}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="max-h-80 overflow-auto rounded-lg border border-border">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted/70 text-[11px] text-muted-foreground">
            <tr>
              <th className="px-2 py-1.5 text-start font-medium">{mt(lang, "view.account")}</th>
              <th className="px-2 py-1.5 text-start font-medium">{mt(lang, "view.name")}</th>
              <th className="px-2 py-1.5 text-end font-medium">{mt(lang, "review.debit")}</th>
              <th className="px-2 py-1.5 text-end font-medium">{mt(lang, "review.credit")}</th>
              <th className="px-2 py-1.5 text-end font-medium">{mt(lang, "review.balance")}</th>
            </tr>
          </thead>
          <tbody>
            {mizan.rows.map((row) => (
              <tr key={row.id || `${row.code}-${row.index}`} className="border-t border-border/60">
                <td className="px-2 py-1 digits text-foreground whitespace-nowrap">{row.code}</td>
                <td className="px-2 py-1 text-muted-foreground">{row.name || "—"}</td>
                <td className="px-2 py-1 text-end digits text-foreground">{formatNumber(row.borc)}</td>
                <td className="px-2 py-1 text-end digits text-foreground">{formatNumber(row.alacak)}</td>
                <td className="px-2 py-1 text-end digits font-medium text-foreground">{formatNumber(row.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}