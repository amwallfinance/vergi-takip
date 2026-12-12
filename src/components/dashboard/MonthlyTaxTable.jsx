import React, { useMemo } from "react";
import MonthMatrixTable from "@/components/reports/MonthMatrixTable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLang } from "@/lib/LanguageContext";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

// Monthly tax cost per declaration type, optionally scoped to one company.
export default function MonthlyTaxTable({ companies, declarations, selected, onSelect }) {
  const { t, lang } = useLang();
  const year = new Date().getFullYear();

  const { metrics, data } = useMemo(() => {
    const docs = (declarations || []).filter((d) => selected === "all" || d.company === selected);
    const rows = MONTHS.map((month) => ({ month }));
    const typeTotals = {};

    docs.forEach((doc) => {
      const month = Math.round(num(doc.period_month));
      if (month < 1 || month > 12) return;
      const amount = num(doc.total_amount);
      const row = rows[month - 1];
      row[doc.doc_type] = num(row[doc.doc_type]) + amount;
      row.all = num(row.all) + amount;
      typeTotals[doc.doc_type] = num(typeTotals[doc.doc_type]) + amount;
    });

    const types = Object.keys(typeTotals)
      .filter((type) => typeTotals[type] > 0)
      .sort((a, b) => typeTotals[b] - typeTotals[a]);

    const cleaned = rows.map((row) => {
      const out = { month: row.month };
      Object.keys(row).forEach((key) => {
        if (key !== "month" && num(row[key]) > 0) out[key] = num(row[key]);
      });
      return out;
    });

    return {
      metrics: [
        ...types.map((type) => ({
          key: type,
          label: t(`doc.types.${type}`),
          kind: "currency",
        })),
        { key: "all", label: t("dashboard.total_row"), kind: "currency", strong: true },
      ],
      data: cleaned,
    };
  }, [declarations, selected, t]);

  const selectedName = companies.find((c) => c.id === selected)?.name;

  return (
    <MonthMatrixTable
      title={t("dashboard.monthly_tax")}
      subtitle={selected === "all" ? t("dashboard.all_companies") : selectedName}
      note={t("dashboard.monthly_tax_note")}
      year={year}
      lang={lang}
      metrics={metrics}
      data={data}
      filename={`tax-by-declaration-${year}`}
      exportLabel={t("dashboard.export_csv")}
      actions={
        <Select value={selected} onValueChange={onSelect}>
          <SelectTrigger className="h-8 w-[200px] text-xs">
            <SelectValue placeholder={t("dashboard.company_filter")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("dashboard.all_companies")}</SelectItem>
            {companies.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    />
  );
}