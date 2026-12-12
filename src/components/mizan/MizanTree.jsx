import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { formatNumber, formatPercent } from "@/lib/format";
import { mt } from "@/lib/mizanUi";
import { cn } from "@/lib/utils";

// The mizan as a tree: account classes 1..9, their three digit main accounts and,
// when opened, the sub-accounts. Previous month, change and change % per row.
export default function MizanTree({ mizan, previous, lang }) {
  const [open, setOpen] = useState(() => new Set());

  const previousRows = useMemo(() => {
    const map = new Map();
    (previous?.rows || []).forEach((row) => map.set(row.code, row));
    return map;
  }, [previous]);

  const classes = useMemo(() => {
    const map = new Map();
    (mizan?.accounts || []).forEach((account) => {
      const key = account.code.slice(0, 1);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(account);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [mizan]);

  const toggle = (code) =>
    setOpen((list) => {
      const next = new Set(list);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });

  const changeCell = (current, before) => {
    if (before === null || before === undefined) {
      return { change: null, pct: null };
    }
    const change = current - before;
    const pct = before === 0 ? null : (change / Math.abs(before)) * 100;
    return { change, pct };
  };

  const renderValues = (current, before) => {
    const { change, pct } = changeCell(current, before);
    const tone = change === null ? "" : change > 0.009 ? "text-traffic-green" : change < -0.009 ? "text-destructive" : "";
    return (
      <>
        <td className="px-2 py-1.5 text-end text-xs digits text-muted-foreground">{formatNumber(before)}</td>
        <td className="px-2 py-1.5 text-end text-xs digits text-foreground">{formatNumber(current)}</td>
        <td className={cn("px-2 py-1.5 text-end text-xs digits", tone)}>{formatNumber(change)}</td>
        <td className={cn("px-2 py-1.5 text-end text-xs digits", tone)}>{formatPercent(pct, 1)}</td>
      </>
    );
  };

  if (!classes.length) {
    return <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">{mt(lang, "view.empty")}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 text-xs text-muted-foreground">
            <th className="px-3 py-2 text-start font-medium">{mt(lang, "view.account")}</th>
            <th className="px-3 py-2 text-start font-medium">{mt(lang, "view.name")}</th>
            <th className="px-2 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "view.prev")}</th>
            <th className="px-2 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "view.current")}</th>
            <th className="px-2 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "view.change")}</th>
            <th className="px-2 py-2 text-end font-medium whitespace-nowrap">{mt(lang, "view.changePct")}</th>
          </tr>
        </thead>
        <tbody>
          {classes.map(([digit, accounts]) => {
            const total = accounts.reduce((sum, account) => sum + account.balance, 0);
            const before = previous
              ? accounts.reduce((sum, account) => sum + (previousRows.get(account.code)?.balance ?? 0), 0)
              : null;
            return (
              <React.Fragment key={digit}>
                <tr className="border-t border-border bg-secondary/60">
                  <td className="px-3 py-2 text-xs font-semibold text-foreground digits">{digit}xx</td>
                  <td className="px-3 py-2 text-xs font-semibold text-foreground">{mt(lang, `view.class${digit}`)}</td>
                  {renderValues(total, before)}
                </tr>
                {accounts.map((account) => {
                  const prevRow = previousRows.get(account.code);
                  const expanded = open.has(account.code);
                  const hasSubs = account.subs.length > 0;
                  return (
                    <React.Fragment key={account.code}>
                      <tr className="border-t border-border">
                        <td className="px-3 py-1.5 text-xs digits text-foreground whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => hasSubs && toggle(account.code)}
                            className={cn("inline-flex items-center gap-1", hasSubs ? "hover:text-primary" : "cursor-default")}
                          >
                            {hasSubs ? (
                              expanded ? (
                                <ChevronDown className="h-3 w-3 text-muted-foreground" />
                              ) : (
                                <ChevronRight className="h-3 w-3 text-muted-foreground" />
                              )
                            ) : (
                              <span className="w-3" />
                            )}
                            {account.code}
                          </button>
                        </td>
                        <td className="px-3 py-1.5 text-xs text-foreground">
                          {account.name || "—"}
                          {hasSubs && (
                            <span className="ms-1.5 text-[10px] text-muted-foreground">
                              ({account.subs.length} {mt(lang, "view.subs")})
                            </span>
                          )}
                        </td>
                        {renderValues(account.balance, prevRow ? prevRow.balance : previous ? 0 : null)}
                      </tr>
                      {expanded &&
                        account.subs.map((sub) => {
                          const subPrev = previousRows.get(sub.code);
                          return (
                            <tr key={`${account.code}-${sub.code}`} className="border-t border-border/60 bg-muted/20">
                              <td className="px-3 py-1 text-[11px] digits text-muted-foreground whitespace-nowrap ps-7">{sub.code}</td>
                              <td className="px-3 py-1 text-[11px] text-muted-foreground">{sub.name || "—"}</td>
                              {renderValues(sub.balance, subPrev ? subPrev.balance : previous ? 0 : null)}
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}