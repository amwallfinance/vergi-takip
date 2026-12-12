import React from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency, formatNumber } from "@/lib/format";
import { daysLeft, daysText, formatDate } from "@/lib/deadlineChip";
import DaysChip from "./DaysChip";

export default function CompanyCard({ company, stats }) {
  const { t, lang } = useLang();
  const days = daysLeft(stats.deadline?.due_date);

  return (
    <Link to={`/companies/${company.id}`} className="group block h-full">
      <Card className="flex h-full flex-col border-border p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-semibold text-foreground">{company.name}</h3>
            <p className="digits mt-0.5 text-xs text-muted-foreground">VKN {company.vkn}</p>
          </div>
          <Badge variant={company.status === "active" ? "default" : "secondary"} className="shrink-0">
            {company.status === "active" ? t("common.active") : t("common.passive")}
          </Badge>
        </div>

        <p className="mt-5 text-xs text-muted-foreground">{t("dashboard.base_short")}</p>
        <p className="digits mt-1 font-display text-3xl font-semibold tracking-tight text-foreground">
          {formatCurrency(stats.base, 0)}
        </p>

        <div className="mt-5 grid grid-cols-3 border-t border-border pt-3">
          <Cell label={t("panel.vat")} value={formatCurrency(stats.vat, 0)} />
          <Cell label={t("panel.documents")} value={formatNumber(stats.docs, 0)} divider />
          <Cell
            label={t("dashboard.open_tasks")}
            value={formatNumber(stats.tasks, 0)}
            divider
            tone={stats.tasks > 0 ? "red" : undefined}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-xs text-muted-foreground">
            {t("dashboard.next_deadline")}
            {stats.deadline ? (
              <span className="digits ms-1 text-foreground">{formatDate(stats.deadline.due_date)}</span>
            ) : (
              <span className="ms-1">—</span>
            )}
          </span>
          {stats.deadline && <DaysChip days={days} label={daysText(lang, days)} />}
        </div>
      </Card>
    </Link>
  );
}

function Cell({ label, value, divider, tone }) {
  return (
    <div className={divider ? "border-s border-border ps-3" : ""}>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div
        className={`digits mt-0.5 truncate text-lg font-semibold ${
          tone === "red" ? "text-destructive" : "text-foreground"
        }`}
      >
        {value}
      </div>
    </div>
  );
}