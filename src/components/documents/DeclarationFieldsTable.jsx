import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { Input } from "@/components/ui/input";
import { groupDeclarations, groupTitle } from "@/lib/kdvDeclarations";

// Editable view of the boxes extracted from a KDV 1 / KDV 2 declaration,
// grouped by the declaration section they belong to.
export default function DeclarationFieldsTable({ items = [], onChange }) {
  const { t, lang } = useLang();

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("doc.declaration_empty")}</p>;
  }

  const update = (code, value) =>
    onChange(items.map((item) => (item.code === code ? { ...item, value } : item)));

  return (
    <div className="space-y-3">
      <div className="hidden sm:grid grid-cols-[7rem_1fr_9rem] gap-3 px-3 text-[11px] font-medium text-muted-foreground">
        <span>{t("doc.decl_code")}</span>
        <span>{t("doc.decl_field")}</span>
        <span className="text-end">{t("doc.decl_value")}</span>
      </div>

      {groupDeclarations(items).map((group) => (
        <div key={group.key} className="rounded-lg border border-border overflow-hidden">
          <div className="bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground">
            {groupTitle(group.key, lang)}
          </div>
          <div className="divide-y divide-border">
            {group.items.map((item) => (
              <div
                key={item.code}
                className="grid grid-cols-[1fr_8rem] sm:grid-cols-[7rem_1fr_9rem] items-center gap-3 px-3 py-1.5"
              >
                <span className="digits text-[11px] text-muted-foreground sm:block hidden">{item.code}</span>
                <span className="text-xs sm:text-sm text-foreground leading-snug">
                  <span className="digits text-[11px] text-muted-foreground sm:hidden block">{item.code}</span>
                  {item.label}
                </span>
                <Input
                  value={item.value}
                  onChange={(e) => update(item.code, e.target.value)}
                  placeholder="—"
                  className="h-8 digits text-end"
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}