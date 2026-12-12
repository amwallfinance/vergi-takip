import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildWithholdingParties } from "@/lib/yearendReports";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function WithholdingParties() {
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

  const results = useMemo(
    () =>
      targets.map((item) => ({
        company: item,
        rows: buildWithholdingParties({
          docs: (ctx?.docs || []).filter((doc) => doc.company === item.id),
          linesByDoc: ctx?.linesByDoc,
          year,
        }),
      })),
    [ctx, targets, year]
  );

  const exportExcel = () => {
    downloadCsv(
      `withholding-parties-${year}`,
      [rt(lang, "rep.company"), rt(lang, "rep.wp.counterparty"), rt(lang, "rep.wp.type"), rt(lang, "rep.wp.months"), rt(lang, "rep.amount")],
      results.flatMap((result) =>
        result.rows.map((row) => [result.company.name, row.name, row.type, row.months, formatNumber(row.amount)])
      )
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r15")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`withholding-parties-${year}`}
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />}
    >
      {results.map((result) => (
        <div key={result.company.id} className="space-y-2">
          <h2 className="font-display text-sm font-semibold text-foreground">{result.company.name}</h2>
          {result.rows.length === 0 ? (
            <p className="rounded-xl border border-border bg-card px-4 py-8 text-center text-xs text-muted-foreground">
              {rt(lang, "rep.wp.none")}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 text-xs text-muted-foreground">
                    <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.wp.counterparty")}</th>
                    <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.wp.type")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.wp.months")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.amount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.key} className="border-t border-border">
                      <td className="px-3 py-2 text-xs text-foreground">{row.name}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{row.type}</td>
                      <td className="px-3 py-2 text-end text-xs digits">{row.months}</td>
                      <td className="px-3 py-2 text-end text-xs">
                        <Link to={`/declarations/${row.docId}`} className="digits text-primary hover:underline">
                          {formatNumber(row.amount)}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </ReportShell>
  );
}