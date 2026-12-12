import React from "react";
import { Link } from "react-router-dom";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { tl } from "@/lib/overviewUi";
import SectionCard from "./SectionCard";
import StatusPill from "./StatusPill";

// Upcoming payments as a calm timeline: date block, what is due, amount, state.
export default function UpcomingPayments({ lang, items = [], loading = false }) {
  return (
    <SectionCard
      title={rt(lang, "rep.ov.upcoming")}
      bodyClassName="p-0"
      action={
        <Link
          to="/obligations"
          className="text-[12px] font-medium text-primary transition-colors hover:text-primary/80"
        >
          {rt(lang, "rep.ov.viewAll")}
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-3 px-6 py-5">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-10 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <p className="text-[13px] text-muted-foreground">{rt(lang, "rep.ov.noPayments")}</p>
          <Link
            to="/upload"
            className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {rt(lang, "rep.ov.upload")}
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => (
            <Link
              key={item.key}
              to={item.docId ? `/declarations/${item.docId}` : "/upload"}
              className="flex items-center gap-3 px-6 py-3 transition-colors duration-150 hover:bg-muted/50"
            >
              <div className="w-10 shrink-0 text-center">
                <div className="digits text-[17px] font-semibold leading-none text-foreground">
                  {item.day}
                </div>
                <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                  {item.monthShort}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-foreground">
                  {shortType(item.docType)}
                  {item.periodLabel ? ` · ${item.periodLabel}` : ""}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">{item.companyName}</div>
              </div>
              <div className="shrink-0 text-end">
                <div className="digits text-[13px] font-medium text-foreground">
                  {item.amount === null ? (
                    <span title={rt(lang, "rep.ov.noDoc")} className="text-muted-foreground">
                      –
                    </span>
                  ) : (
                    tl(item.amount)
                  )}
                </div>
                <div className="mt-1 flex justify-end">
                  <StatusPill state={item.state} lang={lang} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </SectionCard>
  );
}