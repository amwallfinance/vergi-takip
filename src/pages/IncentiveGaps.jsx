import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildPayroll } from "@/lib/payrollReport";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import StateChip from "@/components/reports/StateChip";
import { Card } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function IncentiveGaps() {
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

  const activeCompany = company === "all" ? companies[0]?.id : company;

  const { gaps, savings } = useMemo(() => {
    const payroll = buildPayroll({
      docs: (ctx?.docs || []).filter((doc) => doc.company === activeCompany),
      linesByDoc: ctx?.linesByDoc,
      fieldsByDoc: ctx?.fieldsByDoc,
      sgkRates: ctx?.sgkRates || [],
      taxSettings: ctx?.taxSettings || {},
      tesvikRules: ctx?.tesvikRules || [],
      year,
    });
    const rows = [];
    let total = 0;
    payroll.forEach((slot) => {
      slot.employees.forEach((employee) => {
        total += employee.incentive || 0;
        if (!employee.kanunNo || !employee.incentive) {
          rows.push({
            key: `${slot.month}-${employee.name}`,
            month: slot.month,
            docId: slot.docId,
            name: employee.name,
            pek: employee.pek,
            kanunNo: employee.kanunNo,
            incentive: employee.incentive,
          });
        }
      });
    });
    return { gaps: rows, savings: total };
  }, [ctx, activeCompany, year]);

  const exportExcel = () => {
    downloadCsv(
      `incentive-gaps-${year}`,
      [rt(lang, "rep.month"), rt(lang, "rep.pay.employee"), rt(lang, "rep.pay.pek"), rt(lang, "rep.pay.kanun"), rt(lang, "rep.pay.incentive")],
      gaps.map((row) => [monthName(row.month, lang), row.name, formatNumber(row.pek), row.kanunNo || "", formatNumber(row.incentive)])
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
      title={rt(lang, "rep.inc.title")}
      subtitle={rt(lang, "rep.inc.desc")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`incentive-gaps-${year}`}
      filters={<ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />}
    >
      <div className="rounded-xl border border-border bg-card px-4 py-3">
        <div className="text-xs text-muted-foreground">{rt(lang, "rep.inc.savings")}</div>
        <div className="mt-1 text-xl font-semibold digits text-traffic-green">{formatNumber(savings)}</div>
      </div>

      {gaps.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {rt(lang, "rep.inc.none")}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 text-xs text-muted-foreground">
                <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.month")}</th>
                <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.pay.employee")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.pek")}</th>
                <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.pay.kanun")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.incentive")}</th>
              </tr>
            </thead>
            <tbody>
              {gaps.map((row) => (
                <tr key={row.key} className="border-t border-border">
                  <td className="px-3 py-2 text-xs">{monthName(row.month, lang)}</td>
                  <td className="px-3 py-2 text-xs text-foreground">{row.name}</td>
                  <td className="px-3 py-2 text-end text-xs digits">{formatNumber(row.pek)}</td>
                  <td className="px-3 py-2 text-xs digits text-muted-foreground">
                    {row.kanunNo || <StateChip state="missing" />}
                  </td>
                  <td className="px-3 py-2 text-end text-xs digits">{formatNumber(row.incentive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ReportShell>
  );
}