import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";
import { isSicil, saveWorkplace, sicilDigits } from "@/lib/workplace";

const EMPTY = { sicil_no_raw: "", unvan: "", sgm: "", address: "" };

export default function WorkplaceDialog({ open, companyId, workplace, onClose, onSaved }) {
  const { lang } = useLang();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      sicil_no_raw: workplace?.sicil_no_raw || workplace?.sicil_no_digits || "",
      unvan: workplace?.unvan || "",
      sgm: workplace?.sgm || "",
      address: workplace?.address || "",
    });
    setError("");
  }, [open, workplace]);

  const digits = sicilDigits(form.sicil_no_raw);
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));

  const submit = async () => {
    if (!isSicil(digits)) {
      setError(dt(lang, "wp.sicil_invalid"));
      return;
    }
    setBusy(true);
    try {
      const saved = await saveWorkplace({ id: workplace?.id, company_id: companyId, ...form });
      onSaved(saved);
      onClose();
    } catch (e) {
      setError(dt(lang, e.message === "sicil_duplicate" ? "wp.sicil_duplicate" : "wp.sicil_invalid"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{dt(lang, "wp.title")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="sicil">{dt(lang, "wp.sicil")}</Label>
            <Input
              id="sicil"
              value={form.sicil_no_raw}
              onChange={(e) => set({ sicil_no_raw: e.target.value })}
              placeholder="270200909158118503437-50/000"
              dir="ltr"
              className="digits"
            />
            <p className={`text-[11px] digits ${isSicil(digits) ? "text-muted-foreground" : "text-traffic-amber"}`}>
              {digits.length} / 26 · {dt(lang, "wp.digits")}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unvan">{dt(lang, "wp.unvan")}</Label>
            <Input id="unvan" value={form.unvan} onChange={(e) => set({ unvan: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sgm">{dt(lang, "wp.sgm")}</Label>
              <Input id="sgm" value={form.sgm} onChange={(e) => set({ sgm: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">{dt(lang, "wp.address")}</Label>
              <Input id="address" value={form.address} onChange={(e) => set({ address: e.target.value })} />
            </div>
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {dt(lang, "review.cancel")}
          </Button>
          <Button onClick={submit} disabled={busy}>
            {dt(lang, "wp.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}