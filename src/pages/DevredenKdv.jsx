import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildDevreden } from "@/lib/analysisReports";
import { buildDevredenCard } from "@/lib/devredenCard";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import MatrixTable from "@/components/reports/MatrixTable";
import DevredenKpiCard from "@/components/reports/DevredenKpiCard";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function DevredenKdv() {
  const { lang } = useLang();
  const [year, setYear] = useState(new Date().getFullYear());
  const [company, setCompany] = useState("all");
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    // The KPI header always shows the latest period on file, whatever the year
    // filter is, so every approved period is loaded once.
    loadReportContext().then((data) => {
      if (!alive) return;
      setCtx(data);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const companies = ctx?.companies || [];
  const targets = company === "all" ? companies : companies.filter((item) => item.id === company);
  const growthMonths = Number(ctx?.reportSettings?.devreden_growth_months) || 3;

  const results = useMemo(
    () =>
      targets.map((item) => ({
        company: item,
        ...buildDevreden({
          docs: (ctx?.docs || []).filter((doc) => doc.company === item.id),
          fieldsByDoc: ctx?.fieldsByDoc,
          year,
          growthMonths,
        }),
      })),
    [ctx, targets, year, growthMonths]
  );

  const cards = useMemo(
    () =>
      targets
        .map((item) => ({
          company: item,
          card: buildDevredenCard({
            docs: ctx?.docs || [],
            fieldsByDoc: ctx?.fieldsByDoc,
            linesByDoc: ctx?.linesByDoc,
            companyId: item.id,
            year,
          }),
        }))
        .filter((entry) => entry.card)
        .sort((a, b) => b.card.devreden - a.card.devreden),
    [ctx, targets, year]
  );

  const columns = Array.from({ length: 12 }, (_, index) => ({ key: index + 1, label: index + 1 }));

  const exportExcel = () => {
    const result = results[0];
    if (!result) return;
    downloadCsv(
      `devreden-kdv-${year}`,
      [rt(lang, "rep.row"), ...columns.map((column) => monthName(column.key, lang)), rt(lang, "rep.total")],
      result.months.map((row) => [
        monthName(row.month, lang),
        row.carriedIn === null ? "" : formatNumber(row.carriedIn),
        row.calculated === null ? "" : formatNumber(row.calculated),
        row.deductions === null ? "" : formatNumber(row.deductions),
        row.carriedOut === null ? "" : formatNumber(row.carriedOut),
        row.change === null ? "" : formatNumber(row.change),
      ])
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r8")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`devreden-kdv-${year}`}
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />}
    >
      {company === "all" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {cards.map((entry) => (
            <DevredenKpiCard key={entry.company.id} card={entry.card} lang={lang} compact />
          ))}
        </div>
      ) : (
        <DevredenKpiCard card={cards[0]?.card} lang={lang} />
      )}

      {results.map((result) => {
        const rows = [
          { key: "carriedIn", cells: result.months.map((row) => ({ value: row.carriedIn, docId: row.docId })) },
          { key: "calculated", cells: result.months.map((row) => ({ value: row.calculated, docId: row.docId })) },
          { key: "deductions", cells: result.months.map((row) => ({ value: row.deductions, docId: row.docId })) },
          { key: "carriedOut", cells: result.months.map((row) => ({ value: row.carriedOut, docId: row.docId })) },
          { key: "change", cells: result.months.map((row) => ({ value: row.change, docId: row.docId })) },
        ];
        return (
          <div key={result.company.id} className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-foreground">{result.company.name}</h2>

            <MatrixTable columns={columns} rows={rows} labelOf={(key) => (key === "__row" ? rt(lang, "rep.row") : rt(lang, `rep.dv.${key}`))} columnLabel={(column) => monthName(column.key, lang).slice(0, 3)} />
          </div>
        );
      })}
    </ReportShell>
  );
}