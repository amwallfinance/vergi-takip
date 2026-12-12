import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { formatNumber, formatPercent } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildReconcile } from "@/lib/yearendReports";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import NumCell from "@/components/reports/NumCell";
import StateChip from "@/components/reports/StateChip";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function YearEndReconcile() {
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
  const tolerance = Number(ctx?.reportSettings?.reconcile_tolerance_pct) || 2;

  const results = useMemo(
    () =>
      targets.map((item) => ({
        company: item,
        rows: buildReconcile({
          docs: (ctx?.docs || []).filter((doc) => doc.company === item.id),
          fieldsByDoc: ctx?.fieldsByDoc,
          receipts: (ctx?.receipts || []).filter((receipt) => receipt.company === item.id),
          year,
          tolerancePct: tolerance,
        }),
      })),
    [ctx, targets, year, tolerance]
  );

  const exportExcel = () => {
    downloadCsv(
      `year-end-reconcile-${year}`,
      [rt(lang, "rep.company"), rt(lang, "rep.late.declaration"), rt(lang, "rep.rec.declared"), rt(lang, "rep.rec.paid"), rt(lang, "rep.rec.diff"), rt(lang, "rep.rec.tolerance")],
      results.flatMap((result) =>
        result.rows.map((row) => [
          result.company.name,
          shortType(row.key),
          row.declared === null ? "" : formatNumber(row.declared),
          row.paid === null ? "" : formatNumber(row.paid),
          row.difference === null ? "" : formatNumber(row.difference),
          row.missing ? "" : row.ok ? rt(lang, "rep.rec.within") : rt(lang, "rep.rec.outside"),
        ])
      )
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r14")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`year-end-reconcile-${year}`}
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />}
    >
      {results.map((result) => (
        <div key={result.company.id} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-foreground">{result.company.name}</h2>
            <span className="text-[11px] text-muted-foreground">
              {rt(lang, "rep.rec.tolerance")}: <span className="digits text-foreground">{formatPercent(tolerance)}</span>
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-xs text-muted-foreground">
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.declaration")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.rec.declared")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.rec.paid")}</th>
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.rec.diff")}</th>
                  <th className="px-3 py-2 text-end font-medium">%</th>
                  <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.f.status")}</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.key} className="border-t border-border">
                    <td className="px-3 py-2 text-xs">{shortType(row.key)}</td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.declared} docId={row.docId} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.paid} /></td>
                    <td className="px-3 py-2 text-end text-xs"><NumCell value={row.difference} /></td>
                    <td className="px-3 py-2 text-end text-xs digits">{row.pct === null ? "—" : formatPercent(row.pct)}</td>
                    <td className="px-3 py-2 text-xs">
                      {row.missing ? (
                        <StateChip state="missing" />
                      ) : row.ok ? (
                        <StateChip state="approved" label={rt(lang, "rep.rec.within")} />
                      ) : (
                        <StateChip state="late" label={rt(lang, "rep.rec.outside")} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </ReportShell>
  );
}