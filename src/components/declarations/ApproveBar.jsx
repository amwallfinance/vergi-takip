import React, { useState } from "react";
import { Check, Lock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function ApproveBar({ status, hasErrors, busy, onApprove, onApproveWithNote, onReopen }) {
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const locked = ["approved", "approved_with_note"].includes(status);

  if (locked) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={onReopen} disabled={busy}>
          <RotateCcw className="h-3.5 w-3.5" />
          {dt(lang, "review.reopen")}
        </Button>
        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
          <Lock className="h-3 w-3" />
          {dt(lang, "review.locked")}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={busy || hasErrors} onClick={onApprove}>
          <Check className="h-3.5 w-3.5" />
          {dt(lang, "review.approve")}
        </Button>
        {hasErrors && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)} disabled={busy}>
            {dt(lang, "review.approve_note")}
          </Button>
        )}
      </div>
      {hasErrors && <p className="text-[11px] text-destructive">{dt(lang, "review.errors_block")}</p>}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dt(lang, "review.approve_note")}</DialogTitle>
            <DialogDescription>{dt(lang, "review.reason_hint")}</DialogDescription>
          </DialogHeader>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            placeholder={dt(lang, "review.reason_label")}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {dt(lang, "review.cancel")}
            </Button>
            <Button
              disabled={!note.trim() || busy}
              onClick={() => {
                onApproveWithNote(note.trim());
                setOpen(false);
                setNote("");
              }}
            >
              {dt(lang, "review.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}