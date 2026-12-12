import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FileSearch, ScanText, ArrowLeftRight, Copy, Trash2, FileText } from "lucide-react";
import { signedFileUrl } from "@/lib/declarations";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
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
import { Checkbox } from "@/components/ui/checkbox";
import StatusChip from "@/components/declarations/StatusChip";
import TypePicker from "@/components/declarations/TypePicker";
import { declarationName, periodLabel, typeLabel } from "@/lib/taxTypes";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function DeclarationRow({
  doc,
  company,
  busy,
  selected,
  onSelect,
  onOpen,
  onChooseType,
  onExtract,
  onCorrection,
  onDuplicateReject,
  onDelete,
}) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [opening, setOpening] = useState(false);
  const confidence = Math.round((Number(doc.confidence) || 0) * 100);

  const openFile = async () => {
    setOpening(true);
    try {
      const url = await signedFileUrl(doc.file_uri);
      if (url) window.open(url, "_blank", "noopener");
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setOpening(false);
    }
  };
  const needsType = doc.status === "needs_type" || doc.doc_type === "UNKNOWN";
  const duplicateOpen = doc.duplicate_of && !doc.duplicate_action;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-3 items-center px-4 py-3 border-b border-border last:border-0">
      <div className="lg:col-span-3 min-w-0 flex items-start gap-2">
        <Checkbox
          checked={!!selected}
          onCheckedChange={() => onSelect?.(doc)}
          className="mt-0.5 shrink-0"
          aria-label={declarationName(doc, lang)}
        />
        <div className="min-w-0">
          <div className="text-sm font-medium text-foreground truncate">{declarationName(doc, lang)}</div>
          <div
            className="text-[11px] text-muted-foreground truncate"
            dir="ltr"
            title={`${dt(lang, "inbox.original_file")}: ${doc.file_name || doc.file_uri || "—"}`}
          >
            {doc.file_name || doc.file_uri}
          </div>
          {doc.error && (
            <div className="text-[10px] text-destructive truncate" title={doc.error}>
              {doc.error}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 min-w-0 text-sm text-foreground">
        <div className="truncate">{company?.name || <span className="text-traffic-amber">{dt(lang, "inbox.no_company")}</span>}</div>
        {doc.company_vkn && (
          <div className="text-[11px] text-muted-foreground digits" dir="ltr">
            VKN {doc.company_vkn}
          </div>
        )}
      </div>

      <div className="lg:col-span-2 min-w-0">
        {needsType ? (
          <div className="space-y-1">
            <TypePicker value="" onChange={onChooseType} disabled={busy} className="h-8 text-xs" />
            {doc.doc_type && doc.doc_type !== "UNKNOWN" && (
              <div className="text-[10px] text-muted-foreground">
                ≈ {typeLabel(doc.doc_type, lang)} · {confidence}%
              </div>
            )}
          </div>
        ) : (
          <div className="text-sm text-foreground truncate">{typeLabel(doc.doc_type, lang)}</div>
        )}
        <div className="text-[11px] text-muted-foreground digits">
          {confidence > 0 ? `%${confidence}` : "—"}
        </div>
      </div>

      <div className="lg:col-span-2 min-w-0">
        <div className="text-sm text-foreground truncate">{periodLabel(doc, lang)}</div>
        <div className="text-[11px] text-muted-foreground">
          v{doc.version || 1}
          {doc.is_correction ? " · Düzeltme" : ""}
        </div>
      </div>

      <div className="lg:col-span-1">
        <StatusChip status={doc.status} />
      </div>

      <div className="lg:col-span-2 flex flex-wrap items-center justify-end gap-1.5">
        {duplicateOpen && (
          <>
            <Button size="sm" variant="outline" disabled={busy} onClick={onCorrection}>
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {dt(lang, "inbox.correction")}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={onDuplicateReject}>
              <Copy className="h-3.5 w-3.5" />
              {dt(lang, "inbox.duplicate_reject")}
            </Button>
          </>
        )}

        {!duplicateOpen && doc.status === "uploaded" && !needsType && (
          <Button size="sm" variant="outline" disabled={busy} onClick={onExtract}>
            <ScanText className="h-3.5 w-3.5" />
            {dt(lang, "inbox.extract")}
          </Button>
        )}

        {!needsType && (
          <Button
            size="sm"
            variant={doc.status === "draft" ? "default" : "outline"}
            asChild
            title={dt(lang, "inbox.review")}
          >
            <Link to={`/declarations/${doc.id}`} onClick={onOpen} aria-label={dt(lang, "inbox.review")}>
              <FileSearch className="h-3.5 w-3.5" />
            </Link>
          </Button>
        )}

        <Button
          size="sm"
          variant="ghost"
          disabled={!doc.file_uri || opening || busy}
          onClick={openFile}
          className="text-muted-foreground hover:text-foreground"
          title={dt(lang, "inbox.open_file")}
        >
          <FileText className="h-3.5 w-3.5" />
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              className="text-muted-foreground hover:text-destructive"
              title={dt(lang, "inbox.delete")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{dt(lang, "inbox.delete_title")}</AlertDialogTitle>
              <AlertDialogDescription>{dt(lang, "inbox.delete_body")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{dt(lang, "inbox.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {dt(lang, "inbox.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}