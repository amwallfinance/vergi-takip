import React from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLang } from "@/lib/LanguageContext";
import { monthName } from "@/lib/auditUi";
import { DOC_TYPES } from "@/lib/documents";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function FilterField({ label, value, onChange, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </div>
  );
}

// Filters for the recent-documents list: year, period month, company and type.
export default function DocumentFilters({ value, years, companies, onChange }) {
  const { t, lang } = useLang();
  const set = (key) => (next) => onChange({ ...value, [key]: next });
  const yearOptions = years.length ? years : [new Date().getFullYear()];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <FilterField label={t("doc.year")} value={value.year} onChange={set("year")}>
        <SelectItem value="all">{t("common.all")}</SelectItem>
        {yearOptions.map((year) => (
          <SelectItem key={year} value={String(year)}>
            {year}
          </SelectItem>
        ))}
      </FilterField>

      <FilterField label={t("doc.month")} value={value.month} onChange={set("month")}>
        <SelectItem value="all">{t("common.all")}</SelectItem>
        {MONTHS.map((month) => (
          <SelectItem key={month} value={String(month)}>
            {monthName(lang, month)}
          </SelectItem>
        ))}
      </FilterField>

      <FilterField label={t("doc.company")} value={value.company} onChange={set("company")}>
        <SelectItem value="all">{t("common.all")}</SelectItem>
        {companies.map((company) => (
          <SelectItem key={company.id} value={company.id}>
            {company.name}
          </SelectItem>
        ))}
      </FilterField>

      <FilterField label={t("common.type")} value={value.type} onChange={set("type")}>
        <SelectItem value="all">{t("common.all")}</SelectItem>
        {DOC_TYPES.map((type) => (
          <SelectItem key={type} value={type}>
            {t(`doc.types.${type}`)}
          </SelectItem>
        ))}
      </FilterField>
    </div>
  );
}