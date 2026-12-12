import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ArrowLeft, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency } from "@/lib/format";
import { deadlineLabel } from "@/lib/dashboardUi";
import { daysLeft, daysText, formatDate } from "@/lib/deadlineChip";
import DaysChip from "./DaysChip";

const TYPE_KEY = { kdv: "kdv", muhtasar: "muhtasar", sgk: "sgk", gecici_vergi: "gkv" };

export default function DeadlinesTable({ obligations, companyNames }) {
  const { t, lang, dir } = useLang();
  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;

  const amount = (o) =>
    Math.max(
      (Number(o.amount_due) || 0) + (Number(o.penalty_amount) || 0) - (Number(o.paid_amount) || 0),
      0
    );

  return (
    <Card className="overflow-hidden border-border p-0">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">{t("dashboard.deadlines")}</h3>
        <Link
          to="/obligations"
          className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          {t("dashboard.view_all")}
          <ArrowIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      {obligations.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
          <CheckCircle2 className="h-6 w-6 text-muted-foreground/50" />
          {t("dashboard.no_deadlines")}
        </div>
      ) : (
        <>
          <table className="hidden w-full text-sm md:table">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="px-5 py-2 text-start font-medium">{t("dashboard.col_type")}</th>
                <th className="px-5 py-2 text-start font-medium">{t("dashboard.col_company")}</th>
                <th className="px-5 py-2 text-start font-medium">{t("dashboard.col_due")}</th>
                <th className="px-5 py-2 text-start font-medium">{t("dashboard.col_days")}</th>
                <th className="px-5 py-2 text-end font-medium">{t("dashboard.col_amount")}</th>
              </tr>
            </thead>
            <tbody>
              {obligations.map((o, i) => {
                const days = daysLeft(o.due_date);
                return (
                  <tr
                    key={o.id}
                    className={cn("border-t border-border", i === 0 && "bg-primary/5")}
                  >
                    <td className="px-5 py-3.5 font-medium text-foreground">
                      {deadlineLabel(lang, TYPE_KEY[o.obligation_type] || o.obligation_type)}
                    </td>
                    <td className="max-w-[16rem] truncate px-5 py-3.5 text-muted-foreground">
                      {companyNames[o.company] || "—"}
                    </td>
                    <td className="digits px-5 py-3.5 text-foreground">{formatDate(o.due_date)}</td>
                    <td className="px-5 py-3.5">
                      <DaysChip days={days} label={daysText(lang, days)} />
                    </td>
                    <td className="digits px-5 py-3.5 text-end font-semibold text-foreground">
                      {formatCurrency(amount(o), 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <ul className="divide-y divide-border md:hidden">
            {obligations.map((o) => {
              const days = daysLeft(o.due_date);
              return (
                <li key={o.id} className="space-y-1.5 px-5 py-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-foreground">
                      {deadlineLabel(lang, TYPE_KEY[o.obligation_type] || o.obligation_type)}
                    </span>
                    <span className="digits text-sm font-semibold text-foreground">
                      {formatCurrency(amount(o), 0)}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {companyNames[o.company] || "—"}
                  </p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="digits text-muted-foreground">{formatDate(o.due_date)}</span>
                    <DaysChip days={days} label={daysText(lang, days)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}