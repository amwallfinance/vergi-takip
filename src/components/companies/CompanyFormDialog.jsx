import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Home as HomeIcon } from "lucide-react";
import { formatCurrency, parseAmount } from "@/lib/format";
import NumberInput from "@/components/documents/NumberInput";

const TYPES = [
  { value: "kurumlar", key: "company.type.kurumlar" },
  { value: "sahis_bilanco", key: "company.type.sahis_bilanco" },
  { value: "sahis_isletme", key: "company.type.sahis_isletme" },
];

const empty = {
  name: "",
  vkn: "",
  tax_office: "",
  company_type: "kurumlar",
  sgk_workplace_no: "",
  muhtasar_period: "monthly",
  activity_code: "",
  capital_amount: "",
  partners: [],
  assigned_accountant: "",
  client_users: [],
  status: "active",
  notes: "",
};

export default function CompanyFormDialog({ open, onClose, company, onSaved }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [form, setForm] = useState(empty);
  const [users, setUsers] = useState({ accountants: [], clients: [] });
  const { user: me } = useAuth();
  // Muhasebeci atamasını yalnızca AMWAL ekibi yapar (müşteri için sunucu da engeller)
  const isStaff = me?.role === "admin" || me?.role === "accountant";
  const [rents, setRents] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (company) {
      setForm({ ...empty, ...company, capital_amount: company.capital_amount ?? "" });
      loadRents(company.id);
    } else {
      setForm(empty);
      setRents([]);
    }
    loadUsers();
  }, [open, company]);

  const loadUsers = async () => {
    try {
      const items = (await base44.entities.User.list()) || [];
      setUsers({
        accountants: items.filter((u) => u.role === "accountant" || u.role === "admin"),
        clients: items.filter((u) => u.role === "client"),
      });
    } catch (e) {
      // ignore
    }
  };

  const loadRents = async (companyId) => {
    try {
      const page = await base44.entities.RentContract.filter({ company: companyId }, { limit: 100 });
      setRents(page.items || []);
    } catch (e) {
      setRents([]);
    }
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const addPartner = () =>
    setForm((f) => ({ ...f, partners: [...f.partners, { name: "", share: "" }] }));
  const updatePartner = (i, k, v) =>
    setForm((f) => {
      const partners = [...f.partners];
      partners[i] = { ...partners[i], [k]: v };
      return { ...f, partners };
    });
  const removePartner = (i) =>
    setForm((f) => ({ ...f, partners: f.partners.filter((_, idx) => idx !== i) }));

  const addRent = () =>
    setRents((r) => [
      ...r,
      {
        _new: true,
        landlord_name: "",
        landlord_type: "individual",
        monthly_rent_amount: "",
        payment_frequency: "monthly",
        declaration_frequency: "monthly",
        subject_to_stopaj: true,
        subject_to_kdv: false,
        start_date: "",
        end_date: "",
      },
    ]);
  const updateRent = (i, k, v) =>
    setRents((r) => {
      const next = [...r];
      next[i] = { ...next[i], [k]: v };
      // auto-set stopaj/kdv by landlord type
      if (k === "landlord_type") {
        next[i].subject_to_stopaj = v === "individual";
        next[i].subject_to_kdv = v === "company";
      }
      return next;
    });
  const removeRent = async (i) => {
    const r = rents[i];
    if (r._new) {
      setRents((arr) => arr.filter((_, idx) => idx !== i));
    } else {
      try {
        await base44.entities.RentContract.delete(r.id);
        setRents((arr) => arr.filter((_, idx) => idx !== i));
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      }
    }
  };

  const save = async () => {
    if (!form.name || !form.vkn) {
      toast({ title: t("common.required"), variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        vkn: form.vkn,
        tax_office: form.tax_office,
        company_type: form.company_type,
        sgk_workplace_no: form.sgk_workplace_no,
        muhtasar_period: form.muhtasar_period,
        activity_code: form.activity_code,
        capital_amount: parseAmount(form.capital_amount),
        partners: (form.partners || []).map((p) => ({ name: p.name, share: parseAmount(p.share) })),
        assigned_accountant: form.assigned_accountant || null,
        client_users: form.client_users || [],
        status: form.status,
        notes: form.notes,
      };

      let companyId = company?.id;
      if (company) {
        await base44.entities.Company.update(company.id, payload);
      } else {
        const created = await base44.entities.Company.create(payload);
        companyId = created.id;
      }

      // save rent contracts
      for (const r of rents) {
        const rPayload = {
          company: companyId,
          landlord_name: r.landlord_name,
          landlord_type: r.landlord_type,
          monthly_rent_amount: parseAmount(r.monthly_rent_amount),
          payment_frequency: r.payment_frequency,
          declaration_frequency: r.declaration_frequency,
          subject_to_stopaj: r.subject_to_stopaj,
          subject_to_kdv: r.subject_to_kdv,
          start_date: r.start_date || null,
          end_date: r.end_date || null,
        };
        if (r._new) {
          if (r.landlord_name) await base44.entities.RentContract.create(rPayload);
        } else {
          await base44.entities.RentContract.update(r.id, rPayload);
        }
      }

      toast({ title: t("common.save") + " ✓" });
      onSaved?.();
      onClose();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} >
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{company ? t("company.edit") : t("company.add")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={t("company.name")} required>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label={t("company.vkn")} required>
              <Input value={form.vkn} onChange={(e) => set("vkn", e.target.value)} className="digits" />
            </Field>
            <Field label={t("company.tax_office")}>
              <Input value={form.tax_office} onChange={(e) => set("tax_office", e.target.value)} />
            </Field>
            <Field label={t("company.company_type")}>
              <Select value={form.company_type} onValueChange={(v) => set("company_type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPES.map((tp) => (
                    <SelectItem key={tp.value} value={tp.value}>{t(tp.key)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t("company.sgk_workplace_no")}>
              <Input value={form.sgk_workplace_no} onChange={(e) => set("sgk_workplace_no", e.target.value)} className="digits" />
            </Field>
            <Field label={t("company.muhtasar_period")}>
              <Select value={form.muhtasar_period} onValueChange={(v) => set("muhtasar_period", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">{t("common.monthly")}</SelectItem>
                  <SelectItem value="quarterly">{t("common.quarterly")}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label={t("company.activity_code")}>
              <Input value={form.activity_code} onChange={(e) => set("activity_code", e.target.value)} className="digits" />
            </Field>
            <Field label={t("company.capital_amount")}>
              <NumberInput value={form.capital_amount} onChange={set("capital_amount")} placeholder="1.234.567,89" />
            </Field>
            {isStaff && (
            <Field label={t("company.assigned_accountant")}>
              <Select value={form.assigned_accountant || ""} onValueChange={(v) => set("assigned_accountant", v)}>
                <SelectTrigger><SelectValue placeholder={t("common.none")} /></SelectTrigger>
                <SelectContent>
                  {users.accountants.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            )}
            <Field label={t("company.status")}>
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t("common.active")}</SelectItem>
                  <SelectItem value="passive">{t("common.passive")}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          {/* Partners */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>{t("company.partners")}</Label>
              <Button type="button" variant="outline" size="sm" onClick={addPartner}>
                <Plus className="h-4 w-4" /> {t("common.add")}
              </Button>
            </div>
            <div className="space-y-2">
              {form.partners.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={p.name}
                    onChange={(e) => updatePartner(i, "name", e.target.value)}
                    placeholder={t("company.partner_name")}
                    className="flex-1"
                  />
                  <NumberInput
                    value={p.share}
                    onChange={(v) => updatePartner(i, "share", v)}
                    placeholder="%"
                    className="w-20"
                    trimZeros
                  />
                  <Button type="button" variant="ghost" size="icon" onClick={() => removePartner(i)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Rent contracts (only when company exists or being created) */}
          <div className="border-t border-border pt-4">
            <div className="flex items-center justify-between mb-2">
              <Label className="flex items-center gap-2"><HomeIcon className="h-4 w-4" /> {t("company.rent_contracts")}</Label>
              <Button type="button" variant="outline" size="sm" onClick={addRent}>
                <Plus className="h-4 w-4" /> {t("rent.add")}
              </Button>
            </div>
            <div className="space-y-3">
              {rents.map((r, i) => (
                <div key={i} className="rounded-lg border border-border p-3 space-y-2 bg-secondary/30">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input value={r.landlord_name} onChange={(e) => updateRent(i, "landlord_name", e.target.value)} placeholder={t("rent.landlord_name")} />
                    <Select value={r.landlord_type} onValueChange={(v) => updateRent(i, "landlord_type", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="individual">{t("rent.landlord_type.individual")}</SelectItem>
                        <SelectItem value="company">{t("rent.landlord_type.company")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <NumberInput value={r.monthly_rent_amount} onChange={(v) => updateRent(i, "monthly_rent_amount", v)} placeholder={t("rent.monthly_rent")} />
                    <Select value={r.declaration_frequency} onValueChange={(v) => updateRent(i, "declaration_frequency", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">{t("common.monthly")}</SelectItem>
                        <SelectItem value="quarterly">{t("common.quarterly")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input type="date" value={r.start_date || ""} onChange={(e) => updateRent(i, "start_date", e.target.value)} />
                    <Input type="date" value={r.end_date || ""} onChange={(e) => updateRent(i, "end_date", e.target.value)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={!!r.subject_to_stopaj} onChange={(e) => updateRent(i, "subject_to_stopaj", e.target.checked)} />
                        {t("rent.subject_to_stopaj")}
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={!!r.subject_to_kdv} onChange={(e) => updateRent(i, "subject_to_kdv", e.target.checked)} />
                        {t("rent.subject_to_kdv")}
                      </label>
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeRent(i)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Field label={t("company.notes")}>
            <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
          </Field>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? t("common.loading") : t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, required, children }) {
  return (
    <div className="space-y-1.5">
      <Label className={required ? "after:content-['*'] after:text-destructive" : ""}>{label}</Label>
      {children}
    </div>
  );
}