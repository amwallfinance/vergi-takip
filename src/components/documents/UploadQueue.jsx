import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Loader2, AlertCircle, FileText, Copy } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { Button } from "@/components/ui/button";

export default function UploadQueue({ items }) {
  const { t } = useLang();
  if (!items.length) return null;

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div
          key={item.key}
          className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
            item.status === "duplicate" ? "border-traffic-amber/40 bg-traffic-amber/5" : "border-border bg-card"
          }`}
        >
          {item.status === "uploading" || item.status === "extracting" ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
          ) : item.status === "review" ? (
            <CheckCircle2 className="h-4 w-4 text-traffic-green shrink-0" />
          ) : item.status === "duplicate" ? (
            <Copy className="h-4 w-4 text-traffic-amber shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-sm font-medium truncate">{item.name}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {item.status === "uploading" && t("doc.uploading")}
              {item.status === "extracting" && t("doc.extracting")}
              {item.status === "review" && t("doc.review_ready")}
              {item.status === "duplicate" && t("doc.duplicate_hint")}
              {item.status === "failed" && t("doc.failed")}
            </p>
          </div>
          {(item.status === "review" || item.status === "failed" || item.status === "duplicate") && item.docId && (
            <Button
              asChild
              size="sm"
              variant={item.status === "review" ? "default" : "outline"}
            >
              <Link to={`/documents/${item.docId}`}>
                {item.status === "failed"
                  ? t("doc.retry")
                  : item.status === "duplicate"
                  ? t("doc.duplicate_open")
                  : t("doc.open_review")}
              </Link>
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}