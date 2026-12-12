import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/LanguageContext";
import { tb } from "@/lib/trialBalanceUi";
import { formatCurrency } from "@/lib/format";

const HEAD = "text-xs font-medium text-muted-foreground px-3 py-2 whitespace-nowrap";
const CELL = "px-3 py-1.5 digits whitespace-nowrap text-end";
const STEP = 50;

export default function AccountsTable({ accounts = [] }) {
  const { lang } = useLang();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(STEP);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return accounts;
    return accounts.filter(
      (a) => String(a.code || "").toLowerCase().includes(term) || String(a.name || "").toLowerCase().includes(term)
    );
  }, [accounts, query]);

  const totals = useMemo(
    () =>
      accounts.reduce(
        (acc, a) => ({ debit: acc.debit + Number(a.debit || 0), credit: acc.credit + Number(a.credit || 0) }),
        { debit: 0, credit: 0 }
      ),
    [accounts]
  );

  return (
    <Card className="border-border overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-border bg-secondary/30">
        <h2 className="font-display font-semibold text-sm text-foreground">{tb(lang, "accounts")}</h2>
        <div className="relative w-full sm:w-64">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(STEP);
            }}
            placeholder={tb(lang, "search_accounts")}
            className="h-8 ps-8 text-xs"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/10">
              <th className={`${HEAD} text-start`}>{tb(lang, "code")}</th>
              <th className={`${HEAD} text-start`}>{tb(lang, "name")}</th>
              <th className={HEAD}>{tb(lang, "debit")}</th>
              <th className={HEAD}>{tb(lang, "credit")}</th>
              <th className={HEAD}>{tb(lang, "balance")}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, limit).map((account, index) => {
              const balance = Number(account.debit || 0) - Number(account.credit || 0);
              return (
                <tr
                  key={`${account.code}-${index}`}
                  className="border-b border-border/60 last:border-0 hover:bg-secondary/20"
                >
                  <td className={`${CELL} text-start text-muted-foreground`}>{account.code || "—"}</td>
                  <td className="px-3 py-1.5 text-start text-foreground">{account.name}</td>
                  <td className={CELL}>{formatCurrency(account.debit || 0)}</td>
                  <td className={CELL}>{formatCurrency(account.credit || 0)}</td>
                  <td className={`${CELL} font-medium text-foreground`}>{formatCurrency(balance)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border bg-secondary/40">
              <td className="px-3 py-2 text-start text-xs font-semibold text-foreground" colSpan={2}>
                {tb(lang, "total")} · {filtered.length}
              </td>
              <td className={`${CELL} font-semibold text-foreground`}>{formatCurrency(totals.debit)}</td>
              <td className={`${CELL} font-semibold text-foreground`}>{formatCurrency(totals.credit)}</td>
              <td className={`${CELL} font-semibold text-foreground`}>
                {formatCurrency(totals.debit - totals.credit)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {filtered.length > limit && (
        <div className="p-3 border-t border-border text-center">
          <Button size="sm" variant="outline" onClick={() => setLimit((l) => l + STEP)}>
            {tb(lang, "show_more")}
          </Button>
        </div>
      )}
    </Card>
  );
}