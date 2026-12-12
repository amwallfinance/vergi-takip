import React, { useEffect, useState } from "react";
import { IdCard, Pencil, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { listWorkplaces, setWorkplaceActive } from "@/lib/workplace";
import WorkplaceDialog from "@/components/companyPanel/WorkplaceDialog";

// The SGK workplaces of one company. SGK documents carry no VKN: these registry
// numbers are what links them to the company.
export default function CompanyWorkplaces({ companyId }) {
  const { lang } = useLang();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = () => {
    setLoading(true);
    listWorkplaces(companyId)
      .then(setItems)
      .catch((e) => toast({ title: e.message, variant: "destructive" }))
      .finally(() => setLoading(false));
  };

  useEffect(load, [companyId]);

  const toggle = async (workplace, active) => {
    try {
      const updated = await setWorkplaceActive(workplace, active);
      setItems((list) => list.map((item) => (item.id === updated.id ? updated : item)));
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  const onSaved = (saved) =>
    setItems((list) => {
      const exists = list.some((item) => item.id === saved.id);
      return exists ? list.map((item) => (item.id === saved.id ? saved : item)) : [...list, saved];
    });

  return (
    <Card className="p-5 space-y-3 border-border">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <IdCard className="h-4 w-4 text-muted-foreground" />
            {dt(lang, "wp.title")}
            <span className="text-xs font-normal text-muted-foreground">({items.length})</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-1">{dt(lang, "wp.subtitle")}</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          {dt(lang, "wp.add")}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground py-4">…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">{dt(lang, "wp.empty")}</p>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">{item.unvan || item.sicil_no_raw}</p>
                <p className="text-[11px] text-muted-foreground digits break-all" dir="ltr">
                  {item.sicil_no_digits}
                  {item.sgm ? ` · SGM ${item.sgm}` : ""}
                </p>
              </div>
              <Switch
                checked={item.active !== false}
                onCheckedChange={(next) => toggle(item, next)}
                aria-label={dt(lang, "wp.active")}
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  setEditing(item);
                  setOpen(true);
                }}
                aria-label={dt(lang, "wp.edit")}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <WorkplaceDialog
        open={open}
        companyId={companyId}
        workplace={editing}
        onClose={() => setOpen(false)}
        onSaved={onSaved}
      />
    </Card>
  );
}