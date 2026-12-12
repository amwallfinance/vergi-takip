import React from "react";
import { Link } from "react-router-dom";
import { FileSpreadsheet, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusChip from "@/components/declarations/StatusChip";
import { useLang } from "@/lib/LanguageContext";
import { mt } from "@/lib/mizanUi";
import { monthName } from "@/lib/taxTypes";

// The uploaded mizan files of the year, with the review / re-read / delete actions
// and the duplicate decision (correction replaces the approved one).
export default function MizanDocList({ docs = [], companies = [], busy, onExtract, onDelete, onCorrection, onDuplicateReject }) {
  const { lang } = useLang();

  if (!docs.length) {
    return <p className="p-8 text-center text-sm text-muted-foreground">{mt(lang, "list.empty")}</p>;
  }

  return (
    <div className="divide-y divide-border">
      {docs.map((doc) => {
        const company = companies.find((item) => item.id === doc.company);
        return (
          <div key={doc.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <Link to={`/declarations/${doc.id}`} className="block truncate text-sm font-medium text-foreground hover:underline">
                {monthName(doc.period_month, lang)} {doc.period_year} · {doc.mizan_basis === "monthly" ? mt(lang, "upload.monthly") : mt(lang, "upload.cumulative")}
              </Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                <span className="truncate">{company?.name || doc.company_name || "—"}</span>
                <span>·</span>
                <span className="digits">
                  {doc.mizan_account_count || 0} {mt(lang, "list.accounts")}
                </span>
                <span>·</span>
                <span className="max-w-[220px] truncate" dir="ltr">{doc.file_name}</span>
              </div>
              {doc.duplicate_of && doc.duplicate_action !== "duplicate" && doc.duplicate_action !== "correction" && (
                <p className="mt-1 text-[11px] text-traffic-amber">{mt(lang, "list.duplicate")}</p>
              )}
            </div>

            <StatusChip status={doc.status} />

            <div className="flex flex-wrap items-center gap-1.5">
              {doc.duplicate_of && !doc.duplicate_action && (
                <>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => onCorrection(doc)}>
                    {mt(lang, "list.correction")}
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => onDuplicateReject(doc)}>
                    {mt(lang, "list.markDuplicate")}
                  </Button>
                </>
              )}
              <Button size="sm" variant="outline" asChild>
                <Link to={`/declarations/${doc.id}`}>{mt(lang, "list.review")}</Link>
              </Button>
              <Button size="icon" variant="ghost" disabled={busy} onClick={() => onExtract(doc)} aria-label={mt(lang, "list.extract")}>
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <Button size="icon" variant="ghost" disabled={busy} onClick={() => onDelete(doc)} aria-label={mt(lang, "list.delete")}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}