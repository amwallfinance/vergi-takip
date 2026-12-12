import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { periodLabel, shortType } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildForecast } from "@/lib/taxForecast";
import { fmtDate } from "@/lib/reportPeriods";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import NumCell from "@/components/reports/NumCell";
import StateChip from "@/components/reports/StateChip";

export default function TaxForecast() {
  const { lang } = useLang();
  const [company, setCompany] = useState("all");
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadReportContext({ years: [new Date().getFullYear(), new Date().getFullYear() - 1] }).then((data) => {
      if (!alive) return;
      setCtx(data);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const companies = ctx?.companies || [];
  const scope = company === "all" ? companies : companies.filter((item) => item.id === company);

  const forecast = useMemo(
    () =>
      buildForecast({
        companies: scope,
        docs: ctx?.docs || [],
        fieldsByDoc: ctx?.fieldsByDoc,
        calendar: ctx?.calendar || [],
      }),
    [ctx, scope]
  );

  const perCompany = useMemo(
    () =>
      scope.map((item) => {
        const rows = forecast.rows.filter((row) => row.companyId === item.id);
        return {
          id: item.id,
          name: item.name,
          b30: rows.filter((row) => row.daysLeft <= 30).reduce((sum, row) => sum + (row.amount || 0), 0),
          b60: rows.filter((row) => row.daysLeft <= 60).reduce((sum, row) => sum + (row.amount || 0), 0),
          b90: rows.reduce((sum, row) => sum + (row.amount || 0), 0),
        };
      }),
    [scope, forecast]
  );

  const exportExcel = () => {
    downloadCsv(
      "tax-forecast",
      [rt(lang, "rep.company"), rt(lang, "rep.late.declaration"), rt(lang, "rep.period"), rt(lang, "rep.fc.due"), rt(lang, "rep.fc.days"), rt(lang, "rep.amount"), rt(lang, "rep.fc.estimated")],
      forecast.rows.map((row) => [
        row.companyName,
        shortType(row.docType),
        periodLabel({ doc_type: row.docType, period_year: row.periodYear, period_month: row.periodMonth }, lang),
        fmtDate(row.dueDate),
        row.daysLeft,
        row.amount === null ? "" : formatNumber(row.amount),
        row.estimated ? rt(lang, "rep.fc.estimated") : rt(lang, "rep.fc.exact"),
      ])
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r11")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName="tax-forecast"
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} />}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {forecast.buckets.map((bucket) => (
          <div key={bucket.limit} className="rounded-xl border border-border bg-card px-4 py-3">
            <div className="text-xs text-muted-foreground">
              {rt(lang, "rep.fc.bucket")} {bucket.limit} {rt(lang, "rep.fc.days")}
            </div>
            <div className="mt-1 text-xl font-semibold digits text-foreground">{formatNumber(bucket.total)}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {bucket.count} · {bucket.estimated} {rt(lang, "rep.fc.estimated")}
            </div>
          </div>
        ))}
      </div>

      {forecast.rows.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {rt(lang, "rep.fc.none")}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-xs text-muted-foreground">
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.fc.due")}</th>
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.company")}</th>
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.declaration")}</th>
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.period")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.fc.days")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.amount")}</th>
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.fc.estimated")}</th>
                </tr>
              </thead>
              <tbody>
                {forecast.rows.map((row) => (
                  <tr key={row.key} className="border-t border-border">
                    <td className="px-3 py-2 text-xs digits text-muted-foreground">{fmtDate(row.dueDate)}</td>
                    <td className="px-3 py-2 text-xs text-foreground">{row.companyName}</td>
                    <td className="px-3 py-2 text-xs">{shortType(row.docType)}</td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {periodLabel({ doc_type: row.docType, period_year: row.periodYear, period_month: row.periodMonth }, lang)}
                    </td>
                    <td className="px-3 py-2 text-end text-xs digits">{row.daysLeft}</td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.amount} docId={row.docId} /></td>
                    <td className="px-3 py-2 text-xs">
                      {row.estimated ? <StateChip state="needs_type" label={rt(lang, "rep.fc.estimated")} /> : <StateChip state="approved" label={rt(lang, "rep.fc.exact")} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-2.5 text-sm font-semibold text-foreground">{rt(lang, "rep.fc.consolidated")}</div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-xs text-muted-foreground">
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.company")}</th>
                  <th className="px-3 py-2 text-end font-medium">30</th>
                  <th className="px-3 py-2 text-end font-medium">60</th>
                  <th className="px-3 py-2 text-end font-medium">90</th>
                </tr>
              </thead>
              <tbody>
                {perCompany.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-3 py-2 text-xs">{row.name}</td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.b30 || null} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.b60 || null} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.b90 || null} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ReportShell>
  );
}