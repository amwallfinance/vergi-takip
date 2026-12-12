import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { mt } from "@/lib/mizanUi";
import { MIZAN_RULE_DEFAULTS } from "@/lib/mizan";

// The ters bakiye rules of the mizan: account, its normal side and whether the
// rule is active. Seeded with the standard chart of accounts on first open.
export default function MizanRulesCard() {
  const { lang } = useLang();
  const { toast } = useToast();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const page = await base44.entities.MizanBalanceRule
      .filter({}, { sort: "account", limit: 200 })
      .catch(() => ({ items: [] }));
    const items = page.items || [];
    if (items.length) {
      setRows(items);
      return;
    }
    const seeded = await base44.entities.MizanBalanceRule.bulkCreate(MIZAN_RULE_DEFAULTS).catch(() => []);
    setRows(Array.isArray(seeded) ? seeded : []);
  };

  useEffect(() => {
    load();
  }, []);

  const patch = (id, changes) => setRows((list) => list.map((row) => (row.id === id ? { ...row, ...changes } : row)));

  const save = async () => {
    setSaving(true);
    try {
      await Promise.all(
        rows.map((row) =>
          base44.entities.MizanBalanceRule.update(row.id, {
            code: row.code || `B${row.account}`,
            account: String(row.account || "").trim(),
            label_tr: row.label_tr || "",
            expected_side: row.expected_side || "debit",
            note_tr: row.note_tr || "",
            active: row.active !== false,
          })
        )
      );
      toast({ title: mt(lang, "settings.saved") });
      await load();
    } catch (error) {
      toast({ title: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const add = async () => {
    const created = await base44.entities.MizanBalanceRule
      .create({ code: "", account: "", label_tr: "", expected_side: "debit", note_tr: "", active: true })
      .catch(() => null);
    if (created) setRows((list) => [...list, created]);
  };

  const remove = async (row) => {
    if (row.id) await base44.entities.MizanBalanceRule.delete(row.id).catch(() => null);
    setRows((list) => list.filter((item) => item.id !== row.id));
  };

  return (
    <Card className="space-y-3 border-border p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">{mt(lang, "settings.title")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{mt(lang, "settings.hint")}</p>
        </div>
        <Button size="sm" variant="outline" onClick={add}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-2 items-end gap-2 md:grid-cols-12">
            <div className="space-y-1 md:col-span-2">
              <div className="text-[11px] text-muted-foreground">{mt(lang, "settings.account")}</div>
              <Input value={row.account || ""} onChange={(event) => patch(row.id, { account: event.target.value })} />
            </div>
            <div className="space-y-1 md:col-span-4">
              <div className="text-[11px] text-muted-foreground">{mt(lang, "settings.label")}</div>
              <Input value={row.label_tr || ""} onChange={(event) => patch(row.id, { label_tr: event.target.value })} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <div className="text-[11px] text-muted-foreground">{mt(lang, "settings.side")}</div>
              <Select value={row.expected_side || "debit"} onValueChange={(value) => patch(row.id, { expected_side: value })}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="debit">{mt(lang, "settings.debit")}</SelectItem>
                  <SelectItem value="credit">{mt(lang, "settings.credit")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 md:col-span-3">
              <Switch checked={row.active !== false} onCheckedChange={(value) => patch(row.id, { active: value })} />
              <span className="text-[11px] text-muted-foreground">{mt(lang, "settings.active")}</span>
            </div>
            <div className="md:col-span-1">
              <Button size="icon" variant="ghost" onClick={() => remove(row)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Button size="sm" onClick={save} disabled={saving}>
          {mt(lang, "settings.save")}
        </Button>
      </div>
    </Card>
  );
}