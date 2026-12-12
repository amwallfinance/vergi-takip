import React from "react";
import { Link } from "react-router-dom";
import { FileImage, FileText } from "lucide-react";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { timeAgo } from "@/lib/overviewUi";
import SectionCard from "./SectionCard";
import StatusPill from "./StatusPill";

// The last files that came in, with the type the system read and its state.
export default function RecentUploads({ lang, items = [], loading = false }) {
  const t = (key) => rt(lang, key);

  return (
    <SectionCard
      title={rt(lang, "rep.ov.recent")}
      bodyClassName="p-0"
      action={
        <Link
          to="/upload"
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
          <p className="text-[13px] text-muted-foreground">{rt(lang, "rep.ov.noRecent")}</p>
          <Link
            to="/upload"
            className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {rt(lang, "rep.ov.upload")}
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => {
            const Icon = String(item.mime || "").startsWith("image/") ? FileImage : FileText;
            return (
              <Link
                key={item.id}
                to={`/declarations/${item.id}`}
                className="flex items-center gap-3 px-6 py-3 transition-colors duration-150 hover:bg-muted/50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                  <Icon className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.5} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-foreground">
                    {shortType(item.docType)}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {item.companyName || "–"}
                  </div>
                </div>
                <div className="shrink-0 text-end">
                  <div className="text-[11px] text-muted-foreground">{timeAgo(item.created, t)}</div>
                  <div className="mt-1 flex justify-end">
                    <StatusPill state={item.state} lang={lang} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}