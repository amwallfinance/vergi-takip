import React, { useEffect, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import { rt } from "@/lib/reportsI18n";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Plus, Trash2 } from "lucide-react";
import ReportSettingsCard from "@/components/reports/ReportSettingsCard";
import MizanRulesCard from "@/components/settings/MizanRulesCard";

const METHOD_LABEL = {
  percent_points_of_PEK: "percent_points_of_PEK",
  daily_amount_min_wage_based: "daily_amount_min_wage_based",
  full_employer_share: "full_employer_share",
};

export default function ReportSettingsPage() {
  const { lang } = useLang();
  const { user } = useAuth();
  const { toast } = useToast();
  const [sgkRates, setSgkRates] = useState([]);
  const [rules, setRules] = useState([]);
  const [taxRows, setTaxRows] = useState([]);
  const [saving, setSaving] = useState(false);

  const admin = user?.role === "admin";

  useEffect(() => {
    if (!admin) return;
    (async () => {
      const [sgkPage, rulePage, taxPage] = await Promise.all([
        base44.entities.SgkRate.filter({}, { sort: "-valid_from", limit: 100 }).catch(() => ({ items: [] })),
        base44.entities.TesvikRule.filter({}, { sort: "-valid_from", limit: 100 }).catch(() => ({ items: [] })),
        base44.entities.TaxSetting.filter({}, { limit: 200 }).catch(() => ({ items: [] })),
      ]);
      setSgkRates(sgkPage.items || []);
      setRules(rulePage.items || []);
      setTaxRows(
        (taxPage.items || []).filter((row) => ["minimum_wage", "min_wage_monthly_gross", "monthly_late_interest_rate"].includes(row.key))
      );
    })();
  }, [admin]);

  if (!admin) {
    return (
      <Card className="p-10 text-center border-border">
        <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground/40" />
        <p className="mt-3 text-muted-foreground">{rt(lang, "rep.set.adminOnly")}</p>
      </Card>
    );
  }

  const saveSgk = async () => {
    setSaving(true);
    try {
      await Promise.all(
        sgkRates.map((row) =>
          base44.entities.SgkRate.update(row.id, {
            employee_pct: Number(row.employee_pct) || 0,
            employee_unemployment_pct: Number(row.employee_unemployment_pct) || 0,
            employer_pct: Number(row.employer_pct) || 0,
            employer_unemployment_pct: Number(row.employer_unemployment_pct) || 0,
            valid_from: row.valid_from || null,
            valid_to: row.valid_to || null,
          })
        )
      );
      toast({ title: rt(lang, "rep.set.saved") });
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const saveRules = async () => {
    setSaving(true);
    try {
      await Promise.all(
        rules.map((row) =>
          base44.entities.TesvikRule.update(row.id, {
            kanun_no: String(row.kanun_no || ""),
            description: row.description || "",
            method: row.method || "percent_points_of_PEK",
            value: Number(row.value) || 0,
            cap: Number(row.cap) || 0,
            valid_from: row.valid_from || null,
            valid_to: row.valid_to || null,
          })
        )
      );
      toast({ title: rt(lang, "rep.set.saved") });
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const saveTax = async () => {
    setSaving(true);
    try {
      await Promise.all(
        taxRows.map((row) =>
          row.id
            ? base44.entities.TaxSetting.update(row.id, { value: Number(row.value) || 0 })
            : base44.entities.TaxSetting.create({ key: row.key, label_tr: row.key, value: Number(row.value) || 0 })
        )
      );
      toast({ title: rt(lang, "rep.set.saved") });
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const addSgk = () =>
    setSgkRates((list) => [
      ...list,
      { id: `new-${Date.now()}`, employee_pct: 14, employee_unemployment_pct: 1, employer_pct: 20.5, employer_unemployment_pct: 2, valid_from: "", valid_to: "" },
    ]);

  const addRule = () =>
    setRules((list) => [
      ...list,
      { id: `new-${Date.now()}`, kanun_no: "", description: "", method: "percent_points_of_PEK", value: 0, cap: 0, valid_from: "", valid_to: "" },
    ]);

  const createSgk = async (row) => {
    const created = await base44.entities.SgkRate.create({
      employee_pct: Number(row.employee_pct) || 0,
      employee_unemployment_pct: Number(row.employee_unemployment_pct) || 0,
      employer_pct: Number(row.employer_pct) || 0,
      employer_unemployment_pct: Number(row.employer_unemployment_pct) || 0,
      valid_from: row.valid_from || null,
      valid_to: row.valid_to || null,
    });
    setSgkRates((list) => list.map((item) => (item.id === row.id ? created : item)));
  };

  const createRule = async (row) => {
    const created = await base44.entities.TesvikRule.create({
      kanun_no: String(row.kanun_no || ""),
      description: row.description || "",
      method: row.method || "percent_points_of_PEK",
      value: Number(row.value) || 0,
      cap: Number(row.cap) || 0,
      valid_from: row.valid_from || null,
      valid_to: row.valid_to || null,
    });
    setRules((list) => list.map((item) => (item.id === row.id ? created : item)));
  };

  const patch = (setter, id, changes) => setter((list) => list.map((row) => (row.id === id ? { ...row, ...changes } : row)));

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">{rt(lang, "rep.set.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{rt(lang, "rep.set.hint")}</p>
      </div>

      <ReportSettingsCard />

      <MizanRulesCard />

      <Card className="space-y-3 border-border p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-foreground">{rt(lang, "rep.set.sgk")}</h2>
          <Button size="sm" variant="outline" onClick={addSgk}><Plus className="h-4 w-4" />{rt(lang, "rep.set.add")}</Button>
        </div>
        <div className="space-y-2">
          {sgkRates.map((row) => (
            <div key={row.id} className="grid grid-cols-2 items-end gap-2 md:grid-cols-7">
              <Field label={rt(lang, "rep.set.employeePct")} value={row.employee_pct} onChange={(v) => patch(setSgkRates, row.id, { employee_pct: v })} />
              <Field label={rt(lang, "rep.set.employeeUnemployment")} value={row.employee_unemployment_pct} onChange={(v) => patch(setSgkRates, row.id, { employee_unemployment_pct: v })} />
              <Field label={rt(lang, "rep.set.employerPct")} value={row.employer_pct} onChange={(v) => patch(setSgkRates, row.id, { employer_pct: v })} />
              <Field label={rt(lang, "rep.set.employerUnemployment")} value={row.employer_unemployment_pct} onChange={(v) => patch(setSgkRates, row.id, { employer_unemployment_pct: v })} />
              <DateField label={rt(lang, "rep.set.from")} value={row.valid_from} onChange={(v) => patch(setSgkRates, row.id, { valid_from: v })} />
              <DateField label={rt(lang, "rep.set.to")} value={row.valid_to} onChange={(v) => patch(setSgkRates, row.id, { valid_to: v })} />
              <div className="flex items-center gap-1">
                {String(row.id).startsWith("new-") && (
                  <Button size="sm" variant="outline" onClick={() => createSgk(row)}>{rt(lang, "rep.set.add")}</Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={async () => {
                    if (!String(row.id).startsWith("new-")) await base44.entities.SgkRate.delete(row.id);
                    setSgkRates((list) => list.filter((item) => item.id !== row.id));
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <Button size="sm" onClick={saveSgk} disabled={saving}>{rt(lang, "rep.set.save")}</Button>
        </div>
      </Card>

      <Card className="space-y-3 border-border p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-foreground">{rt(lang, "rep.set.tesvik")}</h2>
          <Button size="sm" variant="outline" onClick={addRule}><Plus className="h-4 w-4" />{rt(lang, "rep.set.add")}</Button>
        </div>
        <div className="space-y-2">
          {rules.map((row) => (
            <div key={row.id} className="grid grid-cols-2 items-end gap-2 md:grid-cols-8">
              <Field label={rt(lang, "rep.set.kanun")} value={row.kanun_no} text onChange={(v) => patch(setRules, row.id, { kanun_no: v })} />
              <Field label={rt(lang, "rep.set.method")} value={row.method} text onChange={(v) => patch(setRules, row.id, { method: v })} />
              <Field label={rt(lang, "rep.set.value")} value={row.value} onChange={(v) => patch(setRules, row.id, { value: v })} />
              <Field label={rt(lang, "rep.set.cap")} value={row.cap} onChange={(v) => patch(setRules, row.id, { cap: v })} />
              <DateField label={rt(lang, "rep.set.from")} value={row.valid_from} onChange={(v) => patch(setRules, row.id, { valid_from: v })} />
              <DateField label={rt(lang, "rep.set.to")} value={row.valid_to} onChange={(v) => patch(setRules, row.id, { valid_to: v })} />
              <div className="text-[10px] text-muted-foreground md:col-span-1">{METHOD_LABEL[row.method] || ""}</div>
              <div className="flex items-center gap-1">
                {String(row.id).startsWith("new-") && (
                  <Button size="sm" variant="outline" onClick={() => createRule(row)}>{rt(lang, "rep.set.add")}</Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={async () => {
                    if (!String(row.id).startsWith("new-")) await base44.entities.TesvikRule.delete(row.id);
                    setRules((list) => list.filter((item) => item.id !== row.id));
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <Button size="sm" onClick={saveRules} disabled={saving}>{rt(lang, "rep.set.save")}</Button>
        </div>
      </Card>

      <Card className="space-y-3 border-border p-5">
        <h2 className="font-display text-base font-semibold text-foreground">{rt(lang, "rep.set.rules")}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {taxRows.map((row) => (
            <div key={row.id || row.key} className="space-y-1.5">
              <div className="text-xs font-medium text-foreground" dir="ltr">{row.key}</div>
              <Input
                type="number"
                step="any"
                value={row.value ?? ""}
                onChange={(event) =>
                  setTaxRows((list) => list.map((item) => (item.id === row.id || item.key === row.key ? { ...item, value: event.target.value } : item)))
                }
              />
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <Button size="sm" onClick={saveTax} disabled={saving}>{rt(lang, "rep.set.save")}</Button>
        </div>
      </Card>
    </div>
  );
}

function Field({ label, value, onChange, text }) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <Input
        type={text ? "text" : "number"}
        step={text ? undefined : "any"}
        value={value ?? ""}
        onChange={(event) => onChange(text ? event.target.value : Number(event.target.value))}
      />
    </div>
  );
}

function DateField({ label, value, onChange }) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <Input type="date" value={value ? String(value).slice(0, 10) : ""} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}