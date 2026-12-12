import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { useLang } from "@/lib/LanguageContext";
import { ot, typeLabel } from "@/lib/obligationsUi";
import { estimatePenalty } from "@/lib/obligations";
import { formatCurrency, parseAmount } from "@/lib/format";
import NumberInput from "@/components/documents/NumberInput";
import moment from "moment";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export default function PaymentDialog({ obligation, open, onOpenChange, onSaved }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [amountDue, setAmountDue] = useState("");
  const [penalty, setPenalty] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [paidDate, setPaidDate] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!obligation) return;
    const due = Number(obligation.amount_due) || 0;
    const pen = Number(obligation.penalty_amount) || estimatePenalty(due, obligation.due_date);
    setAmountDue(due);
    setPenalty(pen);
    setPaidAmount(obligation.paid_amount !== undefined && obligation.paid_amount !== null ? obligation.paid_amount : "");
    setPaidDate(obligation.paid_date || moment().format("YYYY-MM-DD"));
    setNotes(obligation.notes || "");
    setFile(null);
  }, [obligation]);

  const save = async () => {
    if (!obligation) return;
    setSaving(true);
    try {
      const due = parseAmount(amountDue);
      const pen = parseAmount(penalty);
      const paid = parseAmount(paidAmount);
      const total = due + pen;
      const status = paid <= 0 ? "pending" : paid + 0.01 >= total ? "paid" : "partial";

      const data = {
        amount_due: due,
        penalty_amount: pen,
        paid_amount: paid,
        paid_date: paidDate || undefined,
        status,
        notes,
      };

      if (file) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        data.payment_file_uri = file_uri;
        data.payment_file_name = file.name;
      }

      const updated = await base44.entities.TaxObligation.update(obligation.id, data);
      onSaved(updated || { ...obligation, ...data });
      toast({ title: ot(lang, "saved") });
      onOpenChange(false);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{ot(lang, "dialog_title")}</DialogTitle>
        </DialogHeader>

        {obligation && (
          <div className="text-xs text-muted-foreground -mt-1">
            {typeLabel(lang, obligation.obligation_type)} ·{" "}
            {String(obligation.period_month).padStart(2, "0")}/{obligation.period_year} ·{" "}
            {moment(obligation.due_date).format("DD.MM.YYYY")}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{ot(lang, "amount_due")}</Label>
            <NumberInput value={amountDue} onChange={setAmountDue} />
          </div>
          <div className="space-y-1.5">
            <Label>{ot(lang, "penalty_amount")}</Label>
            <NumberInput value={penalty} onChange={setPenalty} />
          </div>
          <div className="space-y-1.5">
            <Label>{ot(lang, "paid_amount")}</Label>
            <NumberInput value={paidAmount} onChange={setPaidAmount} placeholder="0,00" />
          </div>
          <div className="space-y-1.5">
            <Label>{ot(lang, "paid_date")}</Label>
            <Input type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} className="digits" />
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground">
          {ot(lang, "partial_hint")} · {formatCurrency(parseAmount(amountDue) + parseAmount(penalty))}
        </p>

        <div className="space-y-1.5">
          <Label>{ot(lang, "attachment")}</Label>
          <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <p className="text-[11px] text-muted-foreground">
            {file ? file.name : obligation?.payment_file_name ? ot(lang, "attached") : ot(lang, "attachment_hint")}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label>{ot(lang, "notes")}</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            {ot(lang, "cancel")}
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? ot(lang, "saving") : ot(lang, "save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}