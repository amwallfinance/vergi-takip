import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber, formatPercent } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildPayroll } from "@/lib/payrollReport";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import StateChip from "@/components/reports/StateChip";
import { Card } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function PayrollIndicators() {
  const { lang } = useLang();
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [company, setCompany] = useState("all");
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const allowed = ["admin", "accountant", "client"].includes(user?.role);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadReportContext({ years: [year] }).then((data) => {
      if (!alive) return;
      setCtx(data);
      if (company === "all" && data.companies[0]) setCompany(data.companies[0].id);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [year]);

  const companies = ctx?.companies || [];
  const minWage =
    Number(ctx?.taxSettings?.minimum_wage?.value) ||
    Number(ctx?.taxSettings?.min_wage_monthly_gross?.value) ||
    0;
  const flagLimit = Number(ctx?.reportSettings?.min_wage_share_flag) || 70;

  const activeCompany = company === "all" ? companies[0]?.id : company;

  const rows = useMemo(() => {
    const payroll = buildPayroll({
      docs: (ctx?.docs || []).filter((doc) => doc.company === activeCompany),
      linesByDoc: ctx?.linesByDoc,
      fieldsByDoc: ctx?.fieldsByDoc,
      sgkRates: ctx?.sgkRates || [],
      taxSettings: ctx?.taxSettings || {},
      tesvikRules: ctx?.tesvikRules || [],
      year,
    });
    return payroll.map((slot) => {
      const count = slot.employees.length;
      const minWageCount = minWage ? slot.employees.filter((row) => row.pek <= minWage).length : null;
      const minWageShare = minWageCount !== null && count ? (minWageCount / count) * 100 : null;
      return {
        month: slot.month,
        docId: slot.docId,
        headcount: count || null,
        totalCost: count ? slot.totals.totalCost : null,
        avgCost: count ? slot.totals.totalCost / count : null,
        avgPek: count ? slot.totals.pek / count : null,
        incentiveShare: slot.totals.pek ? (slot.totals.incentive / slot.totals.pek) * 100 : null,
        employerPct: slot.totals.pek ? (slot.totals.employerShare / slot.totals.pek) * 100 : null,
        minWageShare,
        flag: minWageShare !== null && minWageShare > flagLimit,
      };
    });
  }, [ctx, activeCompany, year, minWage, flagLimit]);

  const exportExcel = () => {
    downloadCsv(
      `payroll-indicators-${year}`,
      [rt(lang, "rep.month"), rt(lang, "rep.pi.headcount"), rt(lang, "rep.pay.totalCost"), rt(lang, "rep.pi.avgCost"), rt(lang, "rep.pi.avgPek"), rt(lang, "rep.pi.incentiveShare"), rt(lang, "rep.pi.employerPct"), rt(lang, "rep.pi.minWageShare")],
      rows.map((row) => [
        monthName(row.month, lang),
        row.headcount ?? "",
        row.totalCost === null ? "" : formatNumber(row.totalCost),
        row.avgCost === null ? "" : formatNumber(row.avgCost),
        row.avgPek === null ? "" : formatNumber(row.avgPek),
        row.incentiveShare === null ? "" : formatNumber(row.incentiveShare),
        row.employerPct === null ? "" : formatNumber(row.employerPct),
        row.minWageShare === null ? "" : formatNumber(row.minWageShare),
      ])
    );
  };

  if (!allowed) {
    return (
      <Card className="p-10 text-center border-border">
        <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground/40" />
        <p className="mt-3 text-muted-foreground">{rt(lang, "rep.set.adminOnly")}</p>
      </Card>
    );
  }

  return (
    <ReportShell
      title={rt(lang, "rep.r12")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`payroll-indicators-${year}`}
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />}
    >
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/50 text-xs text-muted-foreground">
              <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.month")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pi.headcount")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.totalCost")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pi.avgCost")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pi.avgPek")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pi.incentiveShare")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pi.employerPct")}</th>
              <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pi.minWageShare")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.month} className="border-t border-border">
                <td className="px-3 py-2 text-xs">{monthName(row.month, lang)}</td>
                <td className="px-3 py-2 text-end text-xs digits">{row.headcount === null ? <StateChip state="missing" /> : row.headcount}</td>
                <td className="px-3 py-2 text-end text-xs digits">{row.totalCost === null ? <StateChip state="missing" /> : formatNumber(row.totalCost)}</td>
                <td className="px-3 py-2 text-end text-xs digits">{row.avgCost === null ? <StateChip state="missing" /> : formatNumber(row.avgCost)}</td>
                <td className="px-3 py-2 text-end text-xs digits">{row.avgPek === null ? <StateChip state="missing" /> : formatNumber(row.avgPek)}</td>
                <td className="px-3 py-2 text-end text-xs digits">{row.incentiveShare === null ? "—" : formatPercent(row.incentiveShare)}</td>
                <td className="px-3 py-2 text-end text-xs digits">{row.employerPct === null ? "—" : formatPercent(row.employerPct)}</td>
                <td className="px-3 py-2 text-end text-xs digits">
                  {row.minWageShare === null ? (
                    "—"
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      {formatPercent(row.minWageShare)}
                      {row.flag && <StateChip state="late" label={rt(lang, "rep.pi.flag")} />}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ReportShell>
  );
}