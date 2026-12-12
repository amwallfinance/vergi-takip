import React from "react";
import moment from "moment";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";
import { tb } from "@/lib/trialBalanceUi";
import { formatCurrency, formatNumber } from "@/lib/format";

export const SIGNAL_STYLE = {
  green: "border-traffic-green/40 bg-traffic-green/10 text-traffic-green",
  yellow: "border-traffic-amber/40 bg-traffic-amber/10 text-traffic-amber",
  red: "border-traffic-red/40 bg-traffic-red/10 text-traffic-red",
};

const STATUS_KEY = {
  uploaded: "status_uploaded",
  analyzing: "status_analyzing",
  ready: "status_ready",
  failed: "status_failed",
};

export default function TrialBalanceList({ records, selectedId, onSelect }) {
  const { lang } = useLang();

  return (
    <Card className="border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-secondary/30">
        <h2 className="font-display font-semibold text-sm text-foreground">{tb(lang, "history")}</h2>
      </div>
      {records.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">{tb(lang, "no_records")}</p>
      ) : (
        <div className="divide-y divide-border">
          {records.map((record) => {
            const active = record.id === selectedId;
            return (
              <button
                key={record.id}
                type="button"
                onClick={() => onSelect(record.id)}
                className={cn(
                  "w-full text-start px-4 py-2.5 transition-colors flex flex-wrap items-center gap-2",
                  active ? "bg-primary/5" : "hover:bg-secondary/40"
                )}
              >
                <span className="text-sm font-medium text-foreground digits">
                  {record.period_month ? `${String(record.period_month).padStart(2, "0")}/${record.period_year}` : "—"}
                </span>
                <span className="text-[11px] text-muted-foreground truncate max-w-[16rem]">
                  {record.file_name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {moment(record.created_date).format("DD.MM.YYYY")}
                </span>
                {record.status === "ready" && (
                  <>
                    <span className="text-[11px] text-muted-foreground digits">
                      {formatNumber(record.account_count || 0, 0)} {tb(lang, "accounts_count")}
                    </span>
                    <span className={cn("text-[10px] rounded-full border px-1.5 py-0.5", SIGNAL_STYLE[record.signal] || SIGNAL_STYLE.red)}>
                      {tb(lang, `signal_${record.signal || "red"}`)} · %{formatNumber(record.score || 0, 0)}
                    </span>
                    <span className="text-[11px] digits text-muted-foreground ms-auto">
                      Δ {formatCurrency(Math.abs(record.difference || 0), 2)}
                    </span>
                  </>
                )}
                {record.status !== "ready" && (
                  <span
                    className={cn(
                      "text-[10px] rounded-full border px-1.5 py-0.5 ms-auto",
                      record.status === "failed"
                        ? SIGNAL_STYLE.red
                        : "border-border bg-secondary text-muted-foreground"
                    )}
                  >
                    {tb(lang, STATUS_KEY[record.status] || "status_uploaded")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}