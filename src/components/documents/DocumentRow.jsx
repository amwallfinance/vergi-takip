import React from "react";
import { Link } from "react-router-dom";
import { FileText, Trash2, Check } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import DocumentStatusBadge from "@/components/documents/DocumentStatusBadge";
import { formatCurrency } from "@/lib/format";
import { DOC_TYPES } from "@/lib/documents";

export default function DocumentRow({ doc, company, selected, onToggle, onApprove, onDelete, onTypeChange, busy }) {
  const { t } = useLang();

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-3 hover:bg-secondary/40 transition-colors">
      <Checkbox
        checked={selected}
        onCheckedChange={onToggle}
        disabled={busy}
        aria-label={t("doc.select_all")}
      />

      <Link to={`/documents/${doc.id}`} className="flex items-center gap-3 min-w-0 flex-1 group">
        <div className="h-9 w-9 rounded-lg bg-secondary flex items-center justify-center shrink-0">
          <FileText className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium truncate group-hover:text-primary transition-colors">
              {t(`doc.types.${doc.doc_type}`)}
            </span>
            <DocumentStatusBadge status={doc.status} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {company || "—"}
            {doc.doc_number ? ` · ${doc.doc_number}` : ""}
            {doc.period_month && doc.period_year ? ` · ${doc.period_month}/${doc.period_year}` : ""}
          </p>
        </div>
        <div className="text-sm font-medium digits shrink-0">{formatCurrency(doc.total_amount || 0)}</div>
      </Link>

      <div className="flex items-center gap-1.5 ms-auto">
        <Select value={doc.doc_type} onValueChange={(v) => onTypeChange(doc.id, v)} disabled={busy}>
          <SelectTrigger className="h-8 w-[190px] text-xs" aria-label={t("doc.change_type")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DOC_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(`doc.types.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-[hsl(var(--traffic-green))]"
          onClick={() => onApprove([doc.id])}
          disabled={busy || doc.status === "confirmed"}
          title={t("doc.bulk_approve")}
        >
          <Check className="h-4 w-4" />
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-destructive"
              disabled={busy}
              title={t("common.delete")}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("doc.bulk_delete_title")}</AlertDialogTitle>
              <AlertDialogDescription>{t("doc.bulk_delete_confirm")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={() => onDelete([doc.id])}>{t("common.delete")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}