import React from "react";
import { useLang } from "@/lib/LanguageContext";
import NumberInput from "@/components/documents/NumberInput";
import Field from "@/components/documents/Field";
import { isVisible, fieldLabel } from "@/lib/documentFieldsConfig";

export default function DocumentAmountFields({ form, set }) {
  const { t, lang } = useLang();
  const show = (f) => isVisible(form.doc_type, f);
  const label = (f, key) => fieldLabel(form.doc_type, f, lang, t(key));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {show("net_amount") && (
        <Field label={label("net_amount", "doc.net_amount")}>
          <NumberInput value={form.net_amount} onChange={(v) => set("net_amount", v)} placeholder="0,00" />
        </Field>
      )}

      {show("kdv_rate") && (
        <Field label={label("kdv_rate", "doc.kdv_rate")}>
          <NumberInput value={form.kdv_rate} onChange={(v) => set("kdv_rate", v)} trimZeros placeholder="20" />
        </Field>
      )}

      {show("kdv_amount") && (
        <Field label={label("kdv_amount", "doc.kdv_amount")}>
          <NumberInput value={form.kdv_amount} onChange={(v) => set("kdv_amount", v)} placeholder="0,00" />
        </Field>
      )}

      {show("stopaj_amount") && (
        <Field label={label("stopaj_amount", "doc.stopaj_amount")}>
          <NumberInput value={form.stopaj_amount} onChange={(v) => set("stopaj_amount", v)} placeholder="0,00" />
        </Field>
      )}

      {show("total_amount") && (
        <Field label={label("total_amount", "doc.total_amount")}>
          <NumberInput value={form.total_amount} onChange={(v) => set("total_amount", v)} className="font-semibold" placeholder="0,00" />
        </Field>
      )}
    </div>
  );
}