import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { et } from "@/lib/employeesUi";
import { formatNumber, parseAmount } from "@/lib/format";
import NumberInput from "@/components/documents/NumberInput";

export default function EmployeeFormDialog({ open, onOpenChange, employee, companyId, onSaved }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      full_name: employee?.full_name || "",
      tckn: employee?.tckn || "",
      position: employee?.position || "",
      hire_date: employee?.hire_date || "",
      gross: employee ? formatNumber(employee.gross_salary, 2) : "",
      income_tax_rate: String(employee?.income_tax_rate ?? 15),
      stamp_tax_rate: String(employee?.stamp_tax_rate ?? 0.759),
      incentive_5510: Boolean(employee?.incentive_5510),
      work_permit_expiry: employee?.work_permit_expiry || "",
      status: employee?.status || "active",
      notes: employee?.notes || "",
    });
  }, [open, employee]);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    if (!form.full_name?.trim()) {
      toast({ title: et(lang, "name_required"), variant: "destructive" });
      return;
    }
    const gross = parseAmount(form.gross);
    if (!gross) {
      toast({ title: et(lang, "salary_required"), variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        company: companyId,
        full_name: form.full_name.trim(),
        tckn: form.tckn || "",
        position: form.position || "",
        hire_date: form.hire_date || "",
        gross_salary: gross,
        income_tax_rate: parseAmount(form.income_tax_rate),
        stamp_tax_rate: parseAmount(form.stamp_tax_rate),
        incentive_5510: Boolean(form.incentive_5510),
        work_permit_expiry: form.work_permit_expiry || "",
        status: form.status,
        notes: form.notes || "",
      };
      if (employee?.id) {
        await base44.entities.Employee.update(employee.id, payload);
      } else {
        await base44.entities.Employee.create(payload);
      }
      toast({ title: et(lang, "saved") });
      onOpenChange(false);
      onSaved();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{employee?.id ? et(lang, "edit") : et(lang, "add")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{et(lang, "name")}</Label>
              <Input value={form.full_name || ""} onChange={(e) => set("full_name")(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "position")}</Label>
              <Input value={form.position || ""} onChange={(e) => set("position")(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "tckn")}</Label>
              <Input
                value={form.tckn || ""}
                inputMode="numeric"
                maxLength={11}
                onChange={(e) => set("tckn")(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "hire_date")}</Label>
              <Input type="date" value={form.hire_date || ""} onChange={(e) => set("hire_date")(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "gross")}</Label>
              <NumberInput
                value={form.gross || ""}
                placeholder="0,00"
                onChange={set("gross")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "income_tax_rate")}</Label>
              <NumberInput
                value={form.income_tax_rate || ""}
                decimals={3}
                trimZeros
                onChange={set("income_tax_rate")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "stamp_tax_rate")}</Label>
              <NumberInput
                value={form.stamp_tax_rate || ""}
                decimals={3}
                trimZeros
                onChange={set("stamp_tax_rate")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "work_permit")}</Label>
              <Input
                type="date"
                value={form.work_permit_expiry || ""}
                onChange={(e) => set("work_permit_expiry")(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{et(lang, "status")}</Label>
              <Select value={form.status} onValueChange={set("status")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{et(lang, "active")}</SelectItem>
                  <SelectItem value="passive">{et(lang, "passive")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-md border border-border p-3 sm:col-span-2">
              <div>
                <div className="text-sm font-medium text-foreground">{et(lang, "incentive")}</div>
                <p className="text-[11px] text-muted-foreground">{et(lang, "incentive_hint")}</p>
              </div>
              <Switch
                checked={Boolean(form.incentive_5510)}
                onCheckedChange={(v) => set("incentive_5510")(v)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{et(lang, "notes")}</Label>
            <Textarea rows={2} value={form.notes || ""} onChange={(e) => set("notes")(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {lang === "ar" ? "إلغاء" : lang === "tr" ? "İptal" : "Cancel"}
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {lang === "ar" ? "حفظ" : lang === "tr" ? "Kaydet" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}