import React from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLang } from "@/lib/LanguageContext";
import { formatCurrency } from "@/lib/format";
import { typeLabel } from "@/lib/obligationsUi";

export default function CompanyPanelDeadlines({ items }) {
  const { t, lang } = useLang();
  const today = new Date(new Date().toDateString());

  return (
    <Card className="p-5 border-border">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-foreground">{t("panel.deadlines")}</h2>
        <Link to="/obligations" className="text-xs text-primary hover:underline">
          {t("panel.all")}
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground mt-3">{t("panel.no_deadlines")}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {items.map((o) => {
            const overdue = o.due_date && new Date(o.due_date) < today;
            return (
              <li key={o.id} className="py-2.5 flex items-center gap-2 flex-wrap text-sm">
                <span className="font-medium text-foreground">{typeLabel(lang, o.obligation_type)}</span>
                <span className="text-xs text-muted-foreground digits">
                  {o.period_month}/{o.period_year}
                </span>
                <Badge variant={overdue ? "destructive" : "outline"} className="text-[10px] digits">
                  {overdue ? t("panel.overdue") : o.due_date || "—"}
                </Badge>
                <span className="ms-auto font-medium text-foreground digits">
                  {formatCurrency(o.amount_due || 0, 0)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}