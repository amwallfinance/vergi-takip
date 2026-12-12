import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber, formatPercent } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildEffectiveTax } from "@/lib/effectiveTax";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import NumCell from "@/components/reports/NumCell";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function EffectiveTax() {
  const { lang } = useLang();
  const [year, setYear] = useState(new Date().getFullYear());
  const [company, setCompany] = useState("all");
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadReportContext({ years: [year] }).then((data) => {
      if (!alive) return;
      setCtx(data);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [year]);

  const companies = ctx?.companies || [];

  const perCompany = useMemo(
    () =>
      companies.map((item) => ({
        id: item.id,
        name: item.name,
        ...buildEffectiveTax({
          companyId: item.id,
          companies,
          docs: ctx?.docs || [],
          fieldsByDoc: ctx?.fieldsByDoc,
          linesByDoc: ctx?.linesByDoc,
          receipts: ctx?.receipts || [],
          calendar: ctx?.calendar || [],
          sgkRates: ctx?.sgkRates || [],
          taxSettings: ctx?.taxSettings || {},
          tesvikRules: ctx?.tesvikRules || [],
          year,
        }),
      })),
    [companies, ctx, year]
  );

  const selected = company === "all" ? null : perCompany.find((row) => row.id === company) || null;
  const chartData = (selected?.monthly || []).map((row) => ({
    name: monthName(row.month, lang).slice(0, 3),
    realCost: row.realCostPct,
    paid: row.paidPct,
    docId: row.docId,
  }));

  const exportExcel = () => {
    downloadCsv(
      `effective-tax-${year}`,
      [rt(lang, "rep.company"), rt(lang, "rep.ef.sales"), rt(lang, "rep.cost.realCost"), rt(lang, "rep.cost.govTotal"), rt(lang, "rep.ef.realCostPct"), rt(lang, "rep.ef.paidPct")],
      perCompany.map((row) => [
        row.name,
        row.totalSales === null ? "" : formatNumber(row.totalSales),
        formatNumber(row.realCost),
        formatNumber(row.paidToGov),
        row.realCostPct === null ? "" : formatNumber(row.realCostPct),
        row.paidPct === null ? "" : formatNumber(row.paidPct),
      ])
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r7")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`effective-tax-${year}`}
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />}
    >
      {selected && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Summary label={rt(lang, "rep.ef.sales")} value={formatNumber(selected.totalSales)} />
            <Summary label={rt(lang, "rep.cost.realCost")} value={formatNumber(selected.realCost)} />
            <Summary label={rt(lang, "rep.ef.realCostPct")} value={formatPercent(selected.realCostPct)} tone="text-primary" />
            <Summary label={rt(lang, "rep.ef.paidPct")} value={formatPercent(selected.paidPct)} />
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-3 text-xs font-semibold text-muted-foreground">{rt(lang, "rep.ef.chart")}</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={60} unit="%" />
                  <Tooltip formatter={(value) => `${formatNumber(value)}%`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="realCost" name={rt(lang, "rep.ef.realCostPct")} fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="paid" name={rt(lang, "rep.ef.paidPct")} fill="hsl(var(--chart-3))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-xs text-muted-foreground">
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.month")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.ef.sales")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.cost.realCost")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.cost.govTotal")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.ef.realCostPct")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.ef.paidPct")}</th>
                </tr>
              </thead>
              <tbody>
                {selected.monthly.map((row) => (
                  <tr key={row.month} className="border-t border-border">
                    <td className="px-3 py-2 text-xs">{monthName(row.month, lang)}</td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.sales} docId={row.docId} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.realCost || null} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.paidToGov || null} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.realCostPct} suffix="%" /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.paidPct} suffix="%" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-2.5 text-sm font-semibold text-foreground">{rt(lang, "rep.ef.companies")}</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/50 text-xs text-muted-foreground">
              <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.company")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.ef.sales")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.cost.realCost")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.cost.govTotal")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.ef.realCostPct")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.ef.paidPct")}</th>
            </tr>
          </thead>
          <tbody>
            {perCompany.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-3 py-2 text-xs">
                  <button type="button" className="text-start text-primary hover:underline" onClick={() => setCompany(row.id)}>
                    {row.name}
                  </button>
                </td>
                <td className="px-3 py-2 text-end text-xs"><NumCell value={row.totalSales} /></td>
                <td className="px-3 py-2 text-end text-xs"><NumCell value={row.realCost || null} /></td>
                <td className="px-3 py-2 text-end text-xs"><NumCell value={row.paidToGov || null} /></td>
                <td className="px-3 py-2 text-end text-xs"><NumCell value={row.realCostPct} suffix="%" /></td>
                <td className="px-3 py-2 text-end text-xs"><NumCell value={row.paidPct} suffix="%" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!selected && (
        <p className="text-center text-xs text-muted-foreground">{rt(lang, "rep.ef.pick")}</p>
      )}
    </ReportShell>
  );
}

function Summary({ label, value, tone }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 text-xl font-semibold digits ${tone || "text-foreground"}`}>{value}</div>
    </div>
  );
}