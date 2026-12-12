import React, { useMemo, useState } from "react";
import moment from "moment";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";
import { monthName } from "@/lib/auditUi";
import {
  WEEKDAYS,
  ot,
  statusLabel,
  typeLabel,
} from "@/lib/obligationsUi";
import { OBLIGATION_TYPES, displayStatus } from "@/lib/obligations";
import { formatCurrency, formatNumber } from "@/lib/format";

const TYPE_STYLE = {
  kdv: "border-primary/30 bg-primary/10 text-primary",
  muhtasar: "border-traffic-amber/30 bg-traffic-amber/10 text-traffic-amber",
  sgk: "border-traffic-green/30 bg-traffic-green/10 text-traffic-green",
  gecici_vergi: "border-chart-5/30 bg-chart-5/10 text-chart-5",
};

const STATUS_STYLE = {
  overdue: "border-traffic-red/40 bg-traffic-red/10 text-traffic-red",
  pending: "border-border bg-secondary text-muted-foreground",
  partial: "border-traffic-amber/40 bg-traffic-amber/10 text-traffic-amber",
  paid: "border-traffic-green/40 bg-traffic-green/10 text-traffic-green",
};

export default function ObligationCalendar({ items = [], onUpdate }) {
  const { lang } = useLang();
  const [cursor, setCursor] = useState(() => moment().startOf("month"));
  const [selected, setSelected] = useState(() => moment().format("YYYY-MM-DD"));

  const byDay = useMemo(() => {
    const map = {};
    items.forEach((o) => {
      if (!o.due_date) return;
      const key = moment(o.due_date).format("YYYY-MM-DD");
      map[key] = map[key] || [];
      map[key].push(o);
    });
    return map;
  }, [items]);

  const monthItems = useMemo(
    () => items.filter((o) => o.due_date && moment(o.due_date).isSame(cursor, "month")),
    [items, cursor]
  );

  const cells = useMemo(() => {
    const start = cursor.clone().startOf("isoWeek");
    return Array.from({ length: 42 }, (_, i) => start.clone().add(i, "days"));
  }, [cursor]);

  const dayList = byDay[selected] || [];
  const todayIso = moment().format("YYYY-MM-DD");

  return (
    <div className="border-b border-border">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3">
        <h3 className="font-display font-semibold text-sm text-foreground flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          {ot(lang, "calendar_title")}
        </h3>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => setCursor((c) => c.clone().subtract(1, "month"))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium text-center min-w-[8.5rem]">
            {monthName(lang, cursor.month() + 1)} {cursor.year()}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => setCursor((c) => c.clone().add(1, "month"))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-[11px]"
            onClick={() => {
              setCursor(moment().startOf("month"));
              setSelected(todayIso);
            }}
          >
            {ot(lang, "calendar_today")}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 px-4 pb-3">
        {OBLIGATION_TYPES.map((type) => {
          const list = monthItems.filter((o) => o.obligation_type === type);
          const sum = list.reduce((acc, o) => acc + Number(o.amount_due || 0), 0);
          return (
            <div
              key={type}
              className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1", TYPE_STYLE[type])}
            >
              <span className="text-[10px] font-medium">{typeLabel(lang, type)}</span>
              <span className="text-[10px] font-semibold digits">{formatNumber(list.length, 0)}</span>
              <span className="text-[10px] digits opacity-80">{formatCurrency(sum, 0)}</span>
            </div>
          );
        })}
      </div>

      <div className="px-4 pb-3">
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((label, index) => (
            <div key={index} className="text-[10px] font-medium text-muted-foreground text-center py-1">
              {label[lang] || label.en}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day) => {
            const iso = day.format("YYYY-MM-DD");
            const dayItems = byDay[iso] || [];
            const outside = !day.isSame(cursor, "month");
            const isToday = iso === todayIso;
            const isSelected = iso === selected;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelected(iso)}
                className={cn(
                  "min-h-[72px] rounded-lg border p-1.5 text-start transition-colors",
                  outside
                    ? "border-transparent bg-secondary/20 text-muted-foreground/50"
                    : "border-border bg-card hover:border-primary/40",
                  isToday && !isSelected && "bg-primary/5",
                  isSelected && "border-primary/50 ring-2 ring-primary/30"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium digits">{day.date()}</span>
                  {isToday && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                </div>
                <div className="mt-1 space-y-0.5">
                  {dayItems.slice(0, 2).map((o) => (
                    <div
                      key={o.id}
                      className={cn(
                        "truncate rounded border px-1 py-0.5 text-[9px] font-medium",
                        TYPE_STYLE[o.obligation_type] || "border-border bg-secondary text-muted-foreground"
                      )}
                    >
                      {typeLabel(lang, o.obligation_type)}
                    </div>
                  ))}
                  {dayItems.length > 2 && (
                    <div className="text-[9px] text-muted-foreground">+{dayItems.length - 2}</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border bg-secondary/20 px-4 py-3">
        <p className="text-xs font-medium text-foreground mb-2">
          {moment(selected).format("DD.MM.YYYY")} ·{" "}
          {ot(lang, "calendar_day_count").replace("{count}", formatNumber(dayList.length, 0))}
        </p>
        {dayList.length === 0 ? (
          <p className="text-xs text-muted-foreground">{ot(lang, "calendar_day_empty")}</p>
        ) : (
          <div className="space-y-1.5">
            {dayList.map((o) => {
              const status = displayStatus(o);
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5"
                >
                  <span
                    className={cn(
                      "rounded border px-1.5 py-0.5 text-[10px] font-medium",
                      TYPE_STYLE[o.obligation_type] || "border-border bg-secondary text-muted-foreground"
                    )}
                  >
                    {typeLabel(lang, o.obligation_type)}
                  </span>
                  <span className="text-[11px] text-muted-foreground digits">
                    {String(o.period_month).padStart(2, "0")}/{o.period_year}
                  </span>
                  <span className="text-xs font-semibold digits text-foreground">
                    {formatCurrency(o.amount_due || 0, 0)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-1.5 py-0.5 text-[10px]",
                      STATUS_STYLE[status] || STATUS_STYLE.pending
                    )}
                  >
                    {statusLabel(lang, status)}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ms-auto h-7 text-[11px]"
                    onClick={() => onUpdate?.(o)}
                  >
                    {ot(lang, "update_payment")}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}