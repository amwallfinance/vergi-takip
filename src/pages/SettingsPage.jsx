import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { parseAmount } from "@/lib/format";
import NumberInput from "@/components/documents/NumberInput";
import ReportSettingsCard from "@/components/reports/ReportSettingsCard";
import GibCodeMapCard from "@/components/settings/GibCodeMapCard";

const DEFAULTS = {
  kdv_rates: [1, 10, 20],
  corporate_tax_rate: 25,
  domestic_min_corp_tax: 10,
  gkv_rate_sahis: 15,
  rent_stopaj_rate: 20,
  sgk_short_term: 2.25,
  sgk_myo: 21,
  sgk_gss: 12.5,
  sgk_unemployment: 3,
  employee_share: 15,
  sgk_5510_incentive: 2,
  tolerance: 1,
  work_permit_alert_days: [60, 30],
  deadline_kdv: 28,
  deadline_muhtasar: 26,
  deadline_sgk: "last day of following month",
  deadline_gkv: "17th of second month after quarter",
  deadline_kurumlar: "30 April",
  deadline_gelir: "31 March",
};

export default function SettingsPage() {
  const { t } = useLang();
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState(DEFAULTS);
  const [settingsId, setSettingsId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.Settings.filter({}, { limit: 1 });
        const rec = (page.items || [])[0];
        if (rec) {
          setForm({ ...DEFAULTS, ...rec });
          setSettingsId(rec.id);
        } else {
          // create the singleton with defaults
          const created = await base44.entities.Settings.create(DEFAULTS);
          setForm({ ...DEFAULTS, ...created });
          setSettingsId(created.id);
        }
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (user?.role !== "admin") {
    return (
      <Card className="p-10 text-center border-border">
        <ShieldCheck className="h-10 w-10 mx-auto text-muted-foreground/40" />
        <p className="mt-3 text-muted-foreground">{t("settings.only_admin")}</p>
      </Card>
    );
  }

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const addKdv = () => set("kdv_rates", [...form.kdv_rates, 0]);
  const updateKdv = (i, v) => {
    const arr = [...form.kdv_rates];
    arr[i] = parseAmount(v);
    set("kdv_rates", arr);
  };
  const removeKdv = (i) => set("kdv_rates", form.kdv_rates.filter((_, idx) => idx !== i));

  const addAlertDay = () => set("work_permit_alert_days", [...form.work_permit_alert_days, 0]);
  const updateAlertDay = (i, v) => {
    const arr = [...form.work_permit_alert_days];
    arr[i] = parseAmount(v);
    set("work_permit_alert_days", arr);
  };
  const removeAlertDay = (i) => set("work_permit_alert_days", form.work_permit_alert_days.filter((_, idx) => idx !== i));

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        kdv_rates: form.kdv_rates,
        corporate_tax_rate: parseAmount(form.corporate_tax_rate),
        domestic_min_corp_tax: parseAmount(form.domestic_min_corp_tax),
        gkv_rate_sahis: parseAmount(form.gkv_rate_sahis),
        rent_stopaj_rate: parseAmount(form.rent_stopaj_rate),
        sgk_short_term: parseAmount(form.sgk_short_term),
        sgk_myo: parseAmount(form.sgk_myo),
        sgk_gss: parseAmount(form.sgk_gss),
        sgk_unemployment: parseAmount(form.sgk_unemployment),
        employee_share: parseAmount(form.employee_share),
        sgk_5510_incentive: parseAmount(form.sgk_5510_incentive),
        tolerance: parseAmount(form.tolerance),
        work_permit_alert_days: form.work_permit_alert_days,
        deadline_kdv: parseAmount(form.deadline_kdv),
        deadline_muhtasar: parseAmount(form.deadline_muhtasar),
        deadline_sgk: form.deadline_sgk,
        deadline_gkv: form.deadline_gkv,
        deadline_kurumlar: form.deadline_kurumlar,
        deadline_gelir: form.deadline_gelir,
      };
      if (settingsId) {
        await base44.entities.Settings.update(settingsId, payload);
      } else {
        const created = await base44.entities.Settings.create(payload);
        setSettingsId(created.id);
      }
      toast({ title: t("settings.saved") });
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
          {t("settings.title")}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">{t("settings.subtitle")}</p>
      </div>

      {/* Tax rates */}
      <Card className="p-5 border-border space-y-4">
        <SectionTitle>{t("settings.kdv_rates")}</SectionTitle>
        <div className="flex flex-wrap items-center gap-2">
          {form.kdv_rates.map((r, i) => (
            <div key={i} className="flex items-center gap-1">
              <NumberInput value={r} onChange={(v) => updateKdv(i, v)} className="w-24" trimZeros />
              <span className="text-muted-foreground">%</span>
              <Button variant="ghost" size="icon" onClick={() => removeKdv(i)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addKdv}>
            <Plus className="h-4 w-4" /> {t("common.add")}
          </Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
          <NumField label={t("settings.corporate_tax_rate")} value={form.corporate_tax_rate} onChange={(v) => set("corporate_tax_rate", v)} suffix="%" />
          <NumField label={t("settings.domestic_min_corp_tax")} value={form.domestic_min_corp_tax} onChange={(v) => set("domestic_min_corp_tax", v)} suffix="%" />
          <NumField label={t("settings.gkv_rate_sahis")} value={form.gkv_rate_sahis} onChange={(v) => set("gkv_rate_sahis", v)} suffix="%" />
          <NumField label={t("settings.rent_stopaj_rate")} value={form.rent_stopaj_rate} onChange={(v) => set("rent_stopaj_rate", v)} suffix="%" />
        </div>
      </Card>

      {/* SGK rates */}
      <Card className="p-5 border-border space-y-4">
        <SectionTitle>{t("settings.sgk_rates")}</SectionTitle>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <NumField label={t("settings.sgk_short_term")} value={form.sgk_short_term} onChange={(v) => set("sgk_short_term", v)} suffix="%" />
          <NumField label={t("settings.sgk_myo")} value={form.sgk_myo} onChange={(v) => set("sgk_myo", v)} suffix="%" />
          <NumField label={t("settings.sgk_gss")} value={form.sgk_gss} onChange={(v) => set("sgk_gss", v)} suffix="%" />
          <NumField label={t("settings.sgk_unemployment")} value={form.sgk_unemployment} onChange={(v) => set("sgk_unemployment", v)} suffix="%" />
          <NumField label={t("settings.employee_share")} value={form.employee_share} onChange={(v) => set("employee_share", v)} suffix="%" />
          <NumField label={t("settings.sgk_5510_incentive")} value={form.sgk_5510_incentive} onChange={(v) => set("sgk_5510_incentive", v)} suffix="%" />
        </div>
      </Card>

      {/* Tolerance + work permit */}
      <Card className="p-5 border-border space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <NumField label={t("settings.tolerance")} value={form.tolerance} onChange={(v) => set("tolerance", v)} suffix="₺" />
          <div className="space-y-1.5">
            <Label>{t("settings.work_permit_alert_days")}</Label>
            <div className="flex flex-wrap items-center gap-2">
              {form.work_permit_alert_days.map((d, i) => (
                <div key={i} className="flex items-center gap-1">
                  <NumberInput value={d} decimals={0} onChange={(v) => updateAlertDay(i, v)} className="w-24" />
                  <Button variant="ghost" size="icon" onClick={() => removeAlertDay(i)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addAlertDay}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Deadlines */}
      <Card className="p-5 border-border space-y-4">
        <SectionTitle>{t("settings.deadlines")}</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <NumField label={t("settings.deadline_kdv")} value={form.deadline_kdv} decimals={0} onChange={(v) => set("deadline_kdv", v)} />
          <NumField label={t("settings.deadline_muhtasar")} value={form.deadline_muhtasar} decimals={0} onChange={(v) => set("deadline_muhtasar", v)} />
          <TextField label={t("settings.deadline_sgk")} value={form.deadline_sgk} onChange={(v) => set("deadline_sgk", v)} />
          <TextField label={t("settings.deadline_gkv")} value={form.deadline_gkv} onChange={(v) => set("deadline_gkv", v)} />
          <TextField label={t("settings.deadline_kurumlar")} value={form.deadline_kurumlar} onChange={(v) => set("deadline_kurumlar", v)} />
          <TextField label={t("settings.deadline_gelir")} value={form.deadline_gelir} onChange={(v) => set("deadline_gelir", v)} />
        </div>
      </Card>

      <GibCodeMapCard />

      <ReportSettingsCard />

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} size="lg">
          {saving ? t("common.loading") : t("common.save")}
        </Button>
      </div>
    </div>
  );
}

function SectionTitle({ children }) {
  return <h2 className="font-display font-semibold text-base text-foreground">{children}</h2>;
}
function NumField({ label, value, onChange, suffix, decimals = 2 }) {
  // Rates are shown with Turkish decimals (2,25) and no trailing zeros; money keeps 2 decimals.
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="relative">
        <NumberInput
          value={value}
          decimals={decimals}
          trimZeros={suffix === "%"}
          onChange={onChange}
          className={suffix ? "pe-8" : undefined}
        />
        {suffix && <span className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">{suffix}</span>}
      </div>
    </div>
  );
}
function TextField({ label, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}