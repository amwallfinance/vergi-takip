import React from "react";
import { Plus, X } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// Renders one slice of the extra-field list (identity or calculation details)
// while updating the full array, so both slices stay in sync.
export default function ExtraFieldsEditor({ items, onChange, filter = () => true }) {
  const { t } = useLang();

  const entries = items.map((item, index) => ({ item, index })).filter(({ item }) => filter(item));

  const update = (index, key, value) =>
    onChange(items.map((it, idx) => (idx === index ? { ...it, [key]: value } : it)));
  const remove = (index) => onChange(items.filter((_, idx) => idx !== index));
  const add = () => onChange([...items, { label: "", value: "" }]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">{t("doc.extra_fields")}</h3>
        <Button type="button" size="sm" variant="outline" onClick={add}>
          <Plus className="h-4 w-4" />
          {t("doc.add_extra")}
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("doc.no_extra")}</p>
      ) : entries.length === 0 ? null : (
        <div className="space-y-2">
          {entries.map(({ item, index }) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={item.label}
                onChange={(e) => update(index, "label", e.target.value)}
                placeholder={t("doc.extra_label")}
                className="flex-1"
              />
              <Input
                value={item.value}
                onChange={(e) => update(index, "value", e.target.value)}
                placeholder={t("doc.extra_value")}
                className="flex-1 digits"
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}