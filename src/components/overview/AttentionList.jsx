import React from "react";
import { Link } from "react-router-dom";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { cn } from "@/lib/utils";
import SectionCard from "./SectionCard";

const DOT = { error: "bg-traffic-red", warn: "bg-traffic-amber", info: "bg-[#94A3B8]" };

// The five findings that need a decision, most severe first.
export default function AttentionList({ lang, items = [], loading = false }) {
  return (
    <SectionCard
      title={rt(lang, "rep.ov.attention")}
      bodyClassName="p-0"
      action={
        <Link
          to="/reports/findings"
          className="text-[12px] font-medium text-primary transition-colors hover:text-primary/80"
        >
          {rt(lang, "rep.ov.viewAll")}
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-3 px-6 py-5">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-9 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="px-6 py-10 text-center text-[13px] text-muted-foreground">
          {rt(lang, "rep.ov.kpi.noFindings")}
        </p>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => (
            <Link
              key={item.id}
              to={item.documentId ? `/declarations/${item.documentId}` : "/reports/findings"}
              className="flex items-start gap-3 px-6 py-3 transition-colors duration-150 hover:bg-muted/50"
            >
              <span
                className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", DOT[item.severity] || DOT.info)}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13px] leading-snug text-foreground">{item.message}</p>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">
                  {item.ruleCode}
                  {item.companyName ? ` · ${item.companyName}` : ""}
                  {item.docType ? ` · ${shortType(item.docType)}` : ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </SectionCard>
  );
}