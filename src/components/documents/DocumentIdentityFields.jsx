import React from "react";
import { useLang } from "@/lib/LanguageContext";
import { Input } from "@/components/ui/input";
import Field from "@/components/documents/Field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DOC_TYPES } from "@/lib/documents";
import { fieldLabel } from "@/lib/documentFieldsConfig";

export default function DocumentIdentityFields({ form, set, companies = [] }) {
  const { t, lang } = useLang();
  const label = (f, key) => fieldLabel(form.doc_type, f, lang, t(key));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label={t("doc.company")}>
        <Select value={form.company || ""} onValueChange={(v) => set("company", v)}>
          <SelectTrigger>
            <SelectValue placeholder={t("doc.company_not_detected")} />
          </SelectTrigger>
          <SelectContent>
            {companies.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label={t("doc.doc_type")}>
        <Select value={form.doc_type} onValueChange={(v) => set("doc_type", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DOC_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(`doc.types.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label={t("doc.doc_number")}>
        <Input value={form.doc_number} onChange={(e) => set("doc_number", e.target.value)} className="digits" />
      </Field>

      <Field label={t("doc.doc_date")}>
        <Input type="date" value={form.doc_date} onChange={(e) => set("doc_date", e.target.value)} />
      </Field>

      <Field label={t("doc.period")}>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={1}
            max={12}
            value={form.period_month}
            onChange={(e) => set("period_month", e.target.value)}
            placeholder="MM"
            className="digits"
          />
          <Input
            type="number"
            value={form.period_year}
            onChange={(e) => set("period_year", e.target.value)}
            placeholder="YYYY"
            className="digits"
          />
        </div>
      </Field>

      <Field label={label("counterparty_name", "doc.counterparty")}>
        <Input value={form.counterparty_name} onChange={(e) => set("counterparty_name", e.target.value)} />
      </Field>

      <Field label={label("counterparty_vkn", "doc.counterparty_vkn")}>
        <Input value={form.counterparty_vkn} onChange={(e) => set("counterparty_vkn", e.target.value)} className="digits" />
      </Field>
    </div>
  );
}