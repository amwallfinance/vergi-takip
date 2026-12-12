import React from "react";
import moment from "moment";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Paperclip, Pencil } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { ot, statusLabel, typeLabel } from "@/lib/obligationsUi";
import { displayStatus, monthsLate, penaltyOf } from "@/lib/obligations";
import { formatCurrency } from "@/lib/format";
import { monthName } from "@/lib/auditUi";
import { cn } from "@/lib/utils";

const STATUS_CLASS = {
  paid: "border-traffic-green/30 text-traffic-green",
  pending: "border-border text-muted-foreground",
  overdue: "border-traffic-red/40 text-traffic-red",
  partial: "border-traffic-amber/40 text-traffic-amber",
};

export default function ObligationRow({ obligation, onUpdate }) {
  const { lang } = useLang();
  const status = displayStatus(obligation);
  const late = status === "paid" ? 0 : monthsLate(obligation.due_date);
  const penalty = penaltyOf(obligation);
  const paid = Number(obligation.paid_amount) || 0;
  const total = (Number(obligation.amount_due) || 0) + penalty;

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 px-4 py-3 border-b border-border last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-foreground">{typeLabel(lang, obligation.obligation_type)}</span>
          <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", STATUS_CLASS[status])}>
            {statusLabel(lang, status)}
          </Badge>
          {obligation.payment_file_uri && <Paperclip className="h-3 w-3 text-muted-foreground" />}
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5 digits">
          {monthName(lang, obligation.period_month)} {obligation.period_year} ·{" "}
          {ot(lang, "due_date")}: {moment(obligation.due_date).format("DD.MM.YYYY")}
          {late > 0 && (
            <span className="text-traffic-red">
              {" "}
              · {late} {ot(lang, "days_late")}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs digits md:text-right">
        <div>
          <div className="text-muted-foreground">{ot(lang, "amount")}</div>
          <div className="font-medium text-foreground">{formatCurrency(obligation.amount_due)}</div>
        </div>
        <div>
          <div className="text-muted-foreground">{ot(lang, "penalty")}</div>
          <div className={penalty > 0 ? "font-medium text-traffic-red" : "font-medium text-foreground"}>
            {formatCurrency(penalty)}
          </div>
        </div>
        <div>
          <div className="text-muted-foreground">{ot(lang, "paid")}</div>
          <div className={cn("font-medium", paid >= total - 0.01 ? "text-traffic-green" : "text-foreground")}>
            {formatCurrency(paid)}
          </div>
        </div>
      </div>

      <Button size="sm" variant={status === "overdue" ? "default" : "outline"} onClick={() => onUpdate(obligation)}>
        <Pencil className="h-3.5 w-3.5" />
        {status === "paid" ? ot(lang, "edit_amount") : ot(lang, "update_payment")}
      </Button>
    </div>
  );
}