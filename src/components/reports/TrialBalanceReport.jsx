import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { monthName } from "@/lib/auditUi";
import { lt } from "@/lib/reportLedgerUi";
import { formatCurrency, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const SIGNAL_CLASS = {
  green: "bg-[hsl(var(--traffic-green))] text-white",
  yellow: "bg-[hsl(var(--traffic-amber))] text-white",
  red: "bg-[hsl(var(--traffic-red))] text-white",
};

export default function TrialBalanceReport({ balances, lang }) {
  const list = [...balances].sort(
    (a, b) => Number(b.period_year) - Number(a.period_year) || Number(b.period_month) - Number(a.period_month)
  );

  return (
    <Card className="border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-secondary/30 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-sm text-foreground">{lt(lang, "tb_title")}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {list.length ? lt(lang, "tb_sub") : lt(lang, "tb_empty")}
          </p>
        </div>
        <Button asChild variant="outline" size="sm" data-pdf-ignore>
          <Link to="/trial-balance">
            <Scale className="h-3.5 w-3.5" />
            {lt(lang, "upload_tb")}
          </Link>
        </Button>
      </div>

      {!list.length ? (
        <div className="p-10 text-center">
          <Scale className="h-8 w-8 mx-auto text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">{lt(lang, "tb_empty")}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/10">
                {["period", "accounts", "score", "signal", "difference"].map((key) => (
                  <th
                    key={key}
                    className={cn(
                      "text-xs font-medium text-muted-foreground px-3 py-2 whitespace-nowrap",
                      key === "period" ? "text-start" : "text-end"
                    )}
                  >
                    {lt(lang, key)}
                  </th>
                ))}
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((item) => (
                <tr key={item.id} className="hover:bg-secondary/30 transition-colors">
                  <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap">
                    {monthName(lang, item.period_month || 1)} {item.period_year || ""}
                  </td>
                  <td className="px-3 py-2 digits text-end">{formatNumber(item.account_count ?? item.accounts?.length ?? 0, 0)}</td>
                  <td className="px-3 py-2 digits text-end">{item.score != null ? formatNumber(item.score, 0) : "—"}</td>
                  <td className="px-3 py-2 text-end">
                    <Badge className={cn("text-[10px]", SIGNAL_CLASS[item.signal] || "bg-secondary text-foreground")}>
                      {item.signal === "green" ? "OK" : item.signal === "yellow" ? "!" : "✕"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 digits text-end">{formatCurrency(item.difference || 0, 0)}</td>
                  <td className="px-3 py-2 text-end" data-pdf-ignore>
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/trial-balance">
                        {lt(lang, "open_page")}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}