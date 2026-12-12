import React from "react";
import { Building2, FileText, ExternalLink, Loader2 } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { Button } from "@/components/ui/button";
import { formatPercent } from "@/lib/format";

export default function ExtractionSummary({ doc, companyName, onOpenFile, opening }) {
  const { t } = useLang();
  const confidence = Number(doc.confidence || 0);
  const barColor = confidence >= 80 ? "bg-traffic-green" : confidence >= 50 ? "bg-traffic-amber" : "bg-traffic-red";

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex items-start gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">{t("doc.company")}</div>
            <div className="text-sm font-medium truncate">{companyName || "—"}</div>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">{t("doc.file")}</div>
            <div className="text-sm font-medium truncate">{doc.file_name || "—"}</div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-muted-foreground">{t("doc.extraction_confidence")}</span>
          <span className="font-medium digits">{formatPercent(confidence, 0)}</span>
        </div>
        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
          <div className={`h-full ${barColor}`} style={{ width: `${Math.min(Math.max(confidence, 0), 100)}%` }} />
        </div>
      </div>

      {doc.extraction_notes && (
        <div className="rounded-md bg-secondary/60 p-3">
          <div className="text-xs text-muted-foreground mb-1">{t("doc.extraction_notes")}</div>
          <p className="text-sm leading-relaxed">{doc.extraction_notes}</p>
        </div>
      )}

      {doc.file_uri && (
        <Button type="button" variant="outline" className="w-full" onClick={onOpenFile} disabled={opening}>
          {opening ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
          {t("doc.open_file")}
        </Button>
      )}
    </div>
  );
}