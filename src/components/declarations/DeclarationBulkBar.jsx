import React from "react";
import { Trash2, X } from "lucide-react";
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
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function DeclarationBulkBar({ count, busy, onDelete, onClear }) {
  const { lang } = useLang();

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2">
      <div className="text-sm text-foreground">
        <span className="font-semibold digits">{count}</span> {dt(lang, "inbox.selected")}
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" disabled={busy} onClick={onClear}>
          <X className="h-3.5 w-3.5" />
          {dt(lang, "inbox.clear_selection")}
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="destructive" disabled={busy}>
              <Trash2 className="h-3.5 w-3.5" />
              {dt(lang, "inbox.delete_selected")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{dt(lang, "inbox.delete_selected_title")}</AlertDialogTitle>
              <AlertDialogDescription>{dt(lang, "inbox.delete_selected_body")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{dt(lang, "inbox.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {dt(lang, "inbox.delete_selected")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}