import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { rt } from "@/lib/reportsI18n";
import { ensureReportSettings } from "@/lib/reportSettings";

export default function ReportSettingsCard() {
  const { lang } = useLang();
  const { toast } = useToast();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    ensureReportSettings().then(setRows).catch(() => setRows([]));
  }, []);

  const set = (id, patch) =>
    setRows((list) => list.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const save = async () => {
    setSaving(true);
    try {
      await Promise.all(
        rows.map((row) =>
          base44.entities.ReportSetting.update(row.id, {
            value: Number(row.value) || 0,
            description_ar: row.description_ar || "",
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

  return (
    <Card className="space-y-4 border-border p-5">
      <div>
        <h2 className="font-display text-base font-semibold text-foreground">{rt(lang, "rep.set.title")}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{rt(lang, "rep.set.hint")}</p>
      </div>

      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="text-xs font-medium text-foreground" dir="ltr">{row.key}</div>
              <div className="text-[11px] text-muted-foreground">{row.unit}</div>
            </div>
            <div className="md:col-span-2">
              <Input
                type="number"
                step="any"
                value={row.value}
                onChange={(event) => set(row.id, { value: event.target.value })}
              />
            </div>
            <div className="md:col-span-6">
              <Input
                value={row.description_ar || ""}
                onChange={(event) => set(row.id, { description_ar: event.target.value })}
                placeholder={rt(lang, "rep.set.description")}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving || rows.length === 0} size="sm">
          {saving ? rt(lang, "rep.set.saving") : rt(lang, "rep.set.save")}
        </Button>
      </div>
    </Card>
  );
}