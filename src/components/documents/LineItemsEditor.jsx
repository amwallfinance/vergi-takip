import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { useLang } from "@/lib/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import NumberInput from "@/components/documents/NumberInput";

const EMPTY_LINE = {
  description: "",
  quantity: "",
  unit_price: "",
  kdv_rate: "",
  net_amount: "",
  kdv_amount: "",
  total_amount: "",
};

const CELL = "h-8 text-sm";

export default function LineItemsEditor({ items, onChange }) {
  const { t } = useLang();

  const update = (index, key, value) => {
    onChange(items.map((li, i) => (i === index ? { ...li, [key]: value } : li)));
  };

  const remove = (index) => onChange(items.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">{t("doc.line_items")}</h3>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, { ...EMPTY_LINE }])}>
          <Plus className="h-4 w-4" />
          {t("doc.add_line")}
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-2">{t("doc.no_lines")}</p>
      ) : (
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full min-w-[720px] text-sm border-separate border-spacing-y-2">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="text-start font-medium px-1 w-[30%]">{t("doc.line_desc")}</th>
                <th className="text-start font-medium px-1 w-[9%]">{t("doc.qty")}</th>
                <th className="text-start font-medium px-1 w-[14%]">{t("doc.unit_price")}</th>
                <th className="text-start font-medium px-1 w-[10%]">{t("doc.kdv_rate")}</th>
                <th className="text-start font-medium px-1 w-[13%]">{t("doc.net_amount")}</th>
                <th className="text-start font-medium px-1 w-[13%]">{t("doc.kdv_amount")}</th>
                <th className="text-start font-medium px-1 w-[13%]">{t("doc.total_amount")}</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {items.map((li, i) => (
                <tr key={i}>
                  <td className="px-1">
                    <Input value={li.description} onChange={(e) => update(i, "description", e.target.value)} className={CELL} />
                  </td>
                  <td className="px-1">
                    <NumberInput value={li.quantity} onChange={(v) => update(i, "quantity", v)} trimZeros className={CELL} />
                  </td>
                  <td className="px-1">
                    <NumberInput value={li.unit_price} onChange={(v) => update(i, "unit_price", v)} className={CELL} />
                  </td>
                  <td className="px-1">
                    <NumberInput value={li.kdv_rate} onChange={(v) => update(i, "kdv_rate", v)} trimZeros className={CELL} />
                  </td>
                  <td className="px-1">
                    <NumberInput value={li.net_amount} onChange={(v) => update(i, "net_amount", v)} className={CELL} />
                  </td>
                  <td className="px-1">
                    <NumberInput value={li.kdv_amount} onChange={(v) => update(i, "kdv_amount", v)} className={CELL} />
                  </td>
                  <td className="px-1">
                    <NumberInput value={li.total_amount} onChange={(v) => update(i, "total_amount", v)} className={CELL} />
                  </td>
                  <td className="px-1">
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}