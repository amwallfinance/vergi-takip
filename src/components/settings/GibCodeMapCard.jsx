import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import TypePicker from "@/components/declarations/TypePicker";
import { GIB_CODE_DEFAULTS } from "@/lib/gib";

const keyOf = (code) => `gib_code_${String(code).replace(/\D/g, "").padStart(4, "0")}`;

// The main tax code of a GİB accrual slip (0015, 0003, 0033 …) decides which
// declaration the slip belongs to. The table is editable; code falls back to the
// defaults when no row exists.
export default function GibCodeMapCard() {
  const { toast } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newType, setNewType] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.TaxSetting.filter({ group: "mapping" }, { limit: 100 });
        let items = page.items || [];
        if (!items.length) {
          items = await base44.entities.TaxSetting.bulkCreate(
            Object.entries(GIB_CODE_DEFAULTS).map(([code, type]) => ({
              key: keyOf(code),
              label_tr: code,
              group: "mapping",
              unit: "text",
              value_text: type,
            }))
          );
        }
        setRows(items.sort((a, b) => String(a.key).localeCompare(String(b.key))));
      } catch (e) {
        toast({ title: e.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  const codeOf = (row) => String(row.key || "").replace(/\D/g, "");

  const changeType = async (row, type) => {
    if (!type) return;
    setBusy(true);
    try {
      const updated = await base44.entities.TaxSetting.update(row.id, { value_text: type });
      setRows((list) => list.map((item) => (item.id === row.id ? updated : item)));
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    setBusy(true);
    try {
      await base44.entities.TaxSetting.delete(row.id);
      setRows((list) => list.filter((item) => item.id !== row.id));
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    const code = String(newCode).replace(/\D/g, "");
    if (code.length < 3 || code.length > 4 || !newType) return;
    setBusy(true);
    try {
      const created = await base44.entities.TaxSetting.create({
        key: keyOf(code),
        label_tr: code.padStart(4, "0"),
        group: "mapping",
        unit: "text",
        value_text: newType,
      });
      setRows((list) => [...list, created].sort((a, b) => String(a.key).localeCompare(String(b.key))));
      setNewCode("");
      setNewType("");
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5 border-border space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Tahakkuk fişi vergi kodu eşlemesi</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Fişteki ana vergi kodu hangi beyannameye bağlanacağını belirler. Listede olmayan kod bağlanmaz ve işaretlenir.
        </p>
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground">…</div>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.id} className="flex flex-wrap items-center gap-2">
              <span className="text-sm digits text-foreground w-16" dir="ltr">
                {codeOf(row)}
              </span>
              <TypePicker
                value={row.value_text || ""}
                onChange={(type) => changeType(row, type)}
                disabled={busy}
                className="h-8 text-xs w-56"
              />
              <Button variant="ghost" size="icon" disabled={busy} onClick={() => remove(row)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}

          <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-border">
            <div className="space-y-1.5">
              <Label>Vergi kodu</Label>
              <Input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="0015"
                className="w-24 digits"
                dir="ltr"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Beyanname türü</Label>
              <TypePicker value={newType} onChange={setNewType} disabled={busy} className="h-9 text-xs w-56" />
            </div>
            <Button variant="outline" size="sm" onClick={add} disabled={busy || !newCode || !newType}>
              <Plus className="h-4 w-4" /> Ekle
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}