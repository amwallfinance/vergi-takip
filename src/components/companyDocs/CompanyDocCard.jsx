import React from "react";
import moment from "moment";
import { Download, Pencil, Trash2, FileText, Building2, CalendarClock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cd, categoryLabel, fileSizeLabel } from "@/lib/companyDocsUi";

const DAY = 24 * 60 * 60 * 1000;

function expiryState(doc) {
  if (!doc.expiry_date) return null;
  const expiry = moment(doc.expiry_date, "YYYY-MM-DD");
  if (!expiry.isValid()) return null;
  const days = Math.ceil((expiry.startOf("day").valueOf() - moment().startOf("day").valueOf()) / DAY);
  if (days < 0) return { key: "expired", tone: "bg-destructive/10 text-destructive border-destructive/30" };
  if (days <= 60) return { key: "expiring", tone: "bg-traffic-amber/10 text-traffic-amber border-traffic-amber/30" };
  return { key: "valid", tone: "bg-traffic-green/10 text-traffic-green border-traffic-green/30" };
}

export default function CompanyDocCard({ doc, companyName, lang, downloading, canEdit, canDelete, onDownload, onEdit, onDelete }) {
  const state = expiryState(doc);

  return (
    <Card className="border-border p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <FileText className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-foreground truncate">{doc.title}</h3>
          <p className="text-xs text-muted-foreground truncate">{doc.file_name || "—"}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline">{categoryLabel(lang, doc.category)}</Badge>
        {state && (
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${state.tone}`}>
            <CalendarClock className="h-3 w-3" />
            {cd(lang, state.key)}
          </span>
        )}
        <span className="text-[11px] text-muted-foreground digits">{fileSizeLabel(doc.file_size)}</span>
      </div>

      <div className="text-xs text-muted-foreground space-y-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Building2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{companyName || "—"}</span>
        </div>
        <div className="digits">
          {doc.issue_date ? `${cd(lang, "issued")}: ${moment(doc.issue_date).format("DD.MM.YYYY")}` : cd(lang, "no_expiry")}
          {doc.expiry_date ? ` · ${cd(lang, "expires")}: ${moment(doc.expiry_date).format("DD.MM.YYYY")}` : ""}
        </div>
      </div>

      {doc.notes && <p className="text-xs text-muted-foreground line-clamp-2">{doc.notes}</p>}

      <div className="flex items-center gap-2 mt-auto pt-1">
        <Button size="sm" onClick={() => onDownload(doc)} disabled={downloading}>
          <Download className="h-3.5 w-3.5" />
          {cd(lang, "download")}
        </Button>
        {canEdit && (
          <Button size="sm" variant="ghost" onClick={() => onEdit(doc)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        )}
        {canDelete && (
          <Button size="sm" variant="ghost" onClick={() => onDelete(doc)}>
            <Trash2 className="h-3.5 w-3.5 text-destructive" />
          </Button>
        )}
      </div>
    </Card>
  );
}