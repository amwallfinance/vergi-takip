import React from "react";
import { Check, Trash2 } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

export default function DocumentBulkBar({ count, total, allSelected, onToggleAll, onApprove, onDelete, busy }) {
  const { t } = useLang();
  const none = count === 0;

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-secondary/40 border-b border-border">
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <Checkbox
          checked={allSelected ? true : count > 0 ? "indeterminate" : false}
          onCheckedChange={onToggleAll}
          disabled={busy || total === 0}
          aria-label={t("doc.select_all")}
        />
        <span className="text-xs font-medium text-muted-foreground">
          {none ? t("doc.select_all") : `${count} ${t("doc.selected")}`}
        </span>
      </label>

      <div className="flex items-center gap-2 ms-auto">
        <Button type="button" size="sm" variant="outline" disabled={busy || total === 0} onClick={onApprove}>
          <Check className="h-4 w-4" />
          {none ? t("doc.bulk_approve_all") : t("doc.bulk_approve")}
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" size="sm" variant="outline" disabled={busy || total === 0}>
              <Trash2 className="h-4 w-4" />
              {none ? t("doc.bulk_delete_all") : t("doc.bulk_delete")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("doc.bulk_delete_title")}</AlertDialogTitle>
              <AlertDialogDescription>{t("doc.bulk_delete_confirm")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete}>{t("common.delete")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}