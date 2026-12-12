import React from "react";
import { Link } from "react-router-dom";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import useCountUp from "@/hooks/use-count-up";

const CHIP = {
  approved: "bg-traffic-green/15 text-traffic-green",
  draft: "bg-chart-3/15 text-chart-3",
  needs_type: "bg-primary/20 text-primary",
  missing: "bg-destructive/15 text-destructive",
  late: "bg-destructive text-white",
};

const LABEL = {
  approved: "rep.board.approved",
  draft: "rep.board.draft",
  needs_type: "rep.board.needs_type",
  missing: "rep.missing",
  late: "rep.board.late",
};

function DayCount({ days }) {
  const value = useCountUp(days, 700);
  const urgent = days <= 3;
  return (
    <span
      className={`font-lux digits block text-4xl leading-none ${urgent ? "text-destructive" : "text-brass"}`}
    >
      {Math.round(value)}
    </span>
  );
}

export default function DuePanel({ items = [] }) {
  const { lang } = useLang();

  return (
    <aside className="lux-up rounded-[20px] border border-brass/20 bg-stage-raised p-7 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
      <div className="flex items-baseline justify-between gap-3 border-b border-brass/20 pb-4">
        <h2 className="font-lux text-2xl font-medium text-paper">{rt(lang, "rep.board.due10")}</h2>
        <span className="digits text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
          {items.length}
        </span>
      </div>

      <div className="max-h-[560px] divide-y divide-brass/15 overflow-y-auto">
        {items.length === 0 ? (
          <p className="py-6 text-sm text-paper/50">{rt(lang, "rep.board.none_due")}</p>
        ) : (
          items.map((item) => (
            <Link
              key={item.key}
              to={item.docId ? `/declarations/${item.docId}` : "/upload"}
              className="flex items-start gap-4 py-4 transition-colors hover:bg-white/5"
            >
              <div className="w-14 shrink-0 text-center">
                <DayCount days={item.days} />
                <div className="mt-1 text-[10px] uppercase tracking-wide text-paper/45">
                  {item.days === 0 ? rt(lang, "rep.board.today") : rt(lang, "rep.board.day")}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold text-paper">{item.companyName}</div>
                <div className="truncate text-[13px] text-paper/50">
                  {shortType(item.docType, lang)} · {item.periodLabel}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="digits text-[13px] text-paper/70">{item.deadlineLabel}</span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${CHIP[item.state] || CHIP.missing}`}
                  >
                    {rt(lang, LABEL[item.state] || "rep.missing")}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </aside>
  );
}