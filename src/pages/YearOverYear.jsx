import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildYoY } from "@/lib/analysisReports";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import NumCell from "@/components/reports/NumCell";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);
const METRIC_KEYS = ["sales", "calculatedVat", "vatPayable", "withholding", "headcount", "totalPek", "govPayments"];

export default function YearOverYear() {
  const { lang } = useLang();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [company, setCompany] = useState("all");
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadReportContext({ years: [year, year - 1] }).then((data) => {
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

  const results = useMemo(
    () =>
      targets.map((item) => ({
        company: item,
        ...buildYoY({
          docs: (ctx?.docs || []).filter((doc) => doc.company === item.id),
          fieldsByDoc: ctx?.fieldsByDoc,
          receipts: (ctx?.receipts || []).filter((receipt) => receipt.company === item.id),
          year,
          month,
        }),
      })),
    [ctx, targets, year, month]
  );

  const exportExcel = () => {
    const result = results[0];
    if (!result) return;
    downloadCsv(
      `year-over-year-${year}`,
      [rt(lang, "rep.row"), rt(lang, "rep.yy.lastYear"), rt(lang, "rep.yy.thisYear"), rt(lang, "rep.yy.diff"), rt(lang, "rep.yy.change")],
      [...result.month, ...result.ytd].map((row) => [
        rt(lang, `rep.yy.${row.key}`),
        row.previous === null ? "" : formatNumber(row.previous),
        row.current === null ? "" : formatNumber(row.current),
        row.diff === null ? "" : formatNumber(row.diff),
        row.pct === null ? "" : `${formatNumber(row.pct)}%`,
      ])
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r10")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`year-over-year-${year}`}
      filters={
        <ReportFilters
          companies={companies}
          company={company}
          onCompany={setCompany}
          year={year}
          onYear={setYear}
          years={YEARS}
          month={month}
          onMonth={setMonth}
        />
      }
    >
      {results.map((result) => (
        <div key={result.company.id} className="space-y-3">
          <h2 className="font-display text-sm font-semibold text-foreground">{result.company.name}</h2>
          {[
            { key: "month", rows: result.month },
            { key: "ytd", rows: result.ytd },
          ].map((block) => (
            <div key={block.key} className="overflow-x-auto rounded-xl border border-border bg-card">
              <div className="border-b border-border px-4 py-2.5 text-xs font-semibold text-foreground">
                {rt(lang, `rep.yy.${block.key}`)}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 text-xs text-muted-foreground">
                    <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.row")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.yy.lastYear")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.yy.thisYear")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.yy.diff")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.yy.change")}</th>
                  </tr>
                </thead>
                <tbody>
                  {METRIC_KEYS.map((key) => {
                    const row = block.rows.find((item) => item.key === key) || {};
                    return (
                      <tr key={key} className="border-t border-border">
                        <td className="px-3 py-2 text-xs text-foreground">{rt(lang, `rep.yy.${key}`)}</td>
                        <td className="px-3 py-2 text-end text-xs"><NumCell value={row.previous} decimals={key === "headcount" ? 0 : 2} /></td>
                        <td className="px-3 py-2 text-end text-xs"><NumCell value={row.current} decimals={key === "headcount" ? 0 : 2} /></td>
                        <td className="px-3 py-2 text-end text-xs">
                          <span className={`digits ${row.diff > 0 ? "text-traffic-green" : row.diff < 0 ? "text-destructive" : ""}`}>
                            {row.diff === null || row.diff === undefined ? "—" : formatNumber(row.diff, key === "headcount" ? 0 : 2)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-end text-xs">
                          <span className={`digits ${row.pct > 0 ? "text-traffic-green" : row.pct < 0 ? "text-destructive" : ""}`}>
                            {row.pct === null || row.pct === undefined ? "—" : `${formatNumber(row.pct, 1)}%`}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ))}
    </ReportShell>
  );
}