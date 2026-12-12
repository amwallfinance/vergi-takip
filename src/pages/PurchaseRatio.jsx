import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildPurchaseRatio } from "@/lib/analysisReports";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import NumCell from "@/components/reports/NumCell";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);
const TONE = { green: "text-traffic-green", amber: "text-traffic-amber", red: "text-destructive" };

export default function PurchaseRatio() {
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
  const targets = company === "all" ? companies : companies.filter((item) => item.id === company);
  const redThreshold = Number(ctx?.reportSettings?.purchase_sales_red) || 2;

  const results = useMemo(
    () =>
      targets.map((item) => ({
        company: item,
        ...buildPurchaseRatio({
          docs: (ctx?.docs || []).filter((doc) => doc.company === item.id),
          fieldsByDoc: ctx?.fieldsByDoc,
          year,
          redThreshold,
        }),
      })),
    [ctx, targets, year, redThreshold]
  );

  const exportExcel = () => {
    const result = results[0];
    if (!result) return;
    downloadCsv(
      `purchase-sales-${year}`,
      [rt(lang, "rep.month"), rt(lang, "rep.pr.purchases"), rt(lang, "rep.pr.sales"), rt(lang, "rep.pr.ratio")],
      result.months.map((row) => [
        monthName(row.month, lang),
        row.purchases === null ? "" : formatNumber(row.purchases),
        row.sales === null ? "" : formatNumber(row.sales),
        row.ratio === null ? "" : formatNumber(row.ratio),
      ])
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r9")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`purchase-sales-${year}`}
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />}
    >
      {results.map((result) => (
        <div key={result.company.id} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-foreground">{result.company.name}</h2>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-muted-foreground">
                {rt(lang, "rep.pr.threshold")}: <span className="digits text-foreground">{formatNumber(redThreshold, 2)}</span>
              </span>
              <span className="text-muted-foreground">
                {rt(lang, "rep.pr.average")}:{" "}
                <span className={`digits font-medium ${result.average === null ? "" : result.average > redThreshold ? "text-destructive" : result.average >= 1 ? "text-traffic-amber" : "text-traffic-green"}`}>
                  {result.average === null ? "—" : formatNumber(result.average, 2)}
                </span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-xs text-muted-foreground">
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.month")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pr.purchases")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pr.sales")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pr.ratio")}</th>
                </tr>
              </thead>
              <tbody>
                {result.months.map((row) => (
                  <tr key={row.month} className="border-t border-border">
                    <td className="px-3 py-2 text-xs">{monthName(row.month, lang)}</td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.purchases} docId={row.docId} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.sales} docId={row.docId} /></td>
                    <td className={`px-3 py-2 text-end text-xs ${TONE[row.tone] || ""}`}>
                      <NumCell value={row.ratio} docId={row.docId} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.months.map((row) => ({ ...row, name: monthName(row.month, lang).slice(0, 3) }))}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={60} />
                  <Tooltip formatter={(value) => formatNumber(value, 2)} />
                  <Line type="monotone" dataKey="ratio" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ))}
    </ReportShell>
  );
}