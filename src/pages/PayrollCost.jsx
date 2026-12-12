import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildPayroll, payrollYearMatrix, reconcileS01, maskTckn } from "@/lib/payrollReport";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import StateChip from "@/components/reports/StateChip";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShieldCheck } from "lucide-react";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);
const VIEWS = ["month", "year", "card"];
const VALUES = ["cost", "days", "pek", "incentive"];

export default function PayrollCost() {
  const { lang } = useLang();
  const { user } = useAuth();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [company, setCompany] = useState("all");
  const [view, setView] = useState("month");
  const [valueKey, setValueKey] = useState("cost");
  const [employeeKey, setEmployeeKey] = useState("");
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

  const payroll = useMemo(
    () =>
      buildPayroll({
        docs: (ctx?.docs || []).filter((doc) => doc.company === activeCompany),
        linesByDoc: ctx?.linesByDoc,
        fieldsByDoc: ctx?.fieldsByDoc,
        sgkRates: ctx?.sgkRates || [],
        taxSettings: ctx?.taxSettings || {},
        tesvikRules: ctx?.tesvikRules || [],
        year,
      }),
    [ctx, activeCompany, year]
  );

  const monthSlot = payroll[month - 1];
  const matrix = useMemo(() => payrollYearMatrix(payroll), [payroll]);
  const s01 = useMemo(
    () => reconcileS01(payroll, ctx?.reportSettings?.sgk_reconcile_tolerance_tl ?? 1),
    [payroll, ctx]
  );
  const selectedEmployee = matrix.find((row) => row.key === employeeKey) || matrix[0] || null;

  const valueOf = (cell) => {
    if (!cell) return null;
    if (valueKey === "days") return cell.days;
    if (valueKey === "pek") return cell.pek;
    if (valueKey === "incentive") return cell.incentive;
    return cell.totalCost;
  };

  const exportExcel = () => {
    if (view === "month") {
      downloadCsv(
        `payroll-${year}-${month}`,
        [rt(lang, "rep.pay.employee"), rt(lang, "rep.pay.tckn"), rt(lang, "rep.pay.days"), rt(lang, "rep.pay.pek"), rt(lang, "rep.pay.sgkEmployee"), rt(lang, "rep.pay.withheld"), rt(lang, "rep.pay.net"), rt(lang, "rep.pay.sgkEmployer"), rt(lang, "rep.pay.kanun"), rt(lang, "rep.pay.incentive"), rt(lang, "rep.pay.totalCost"), rt(lang, "rep.pay.costPerDay")],
        (monthSlot?.employees || []).map((row) => [
          row.name,
          maskTckn(row.tckn),
          row.days,
          formatNumber(row.pek),
          formatNumber(row.employeeShare),
          formatNumber((row.incomeTax || 0) + (row.stamp || 0)),
          row.net === null ? "" : formatNumber(row.net),
          formatNumber(row.employerShare),
          row.kanunNo,
          formatNumber(row.incentive),
          formatNumber(row.totalCost),
          row.costPerDay === null ? "" : formatNumber(row.costPerDay),
        ])
      );
      return;
    }
    downloadCsv(
      `payroll-year-${year}`,
      [rt(lang, "rep.pay.employee"), ...Array.from({ length: 12 }, (_, i) => monthName(i + 1, lang)), rt(lang, "rep.total")],
      matrix.map((row) => [
        row.name,
        ...Array.from({ length: 12 }, (_, i) => (row.months[i + 1] ? formatNumber(valueOf(row.months[i + 1])) : "")),
        formatNumber(valueKey === "days" ? row.totalDays : valueKey === "pek" ? row.totalPek : valueKey === "incentive" ? row.totalIncentive : row.totalCost),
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
      title={rt(lang, "rep.r3")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`payroll-${year}`}
      filters={
        <>
          <ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} month={month} onMonth={setMonth} />
          <div className="flex flex-wrap items-center gap-1.5">
            {VIEWS.map((item) => (
              <Button key={item} size="sm" variant={view === item ? "default" : "outline"} onClick={() => setView(item)}>
                {rt(lang, `rep.pay.${item}`)}
              </Button>
            ))}
          </div>
        </>
      }
    >
      {s01.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-xs font-semibold text-foreground">{rt(lang, "rep.pay.s01")}</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {s01.map((row) => (
              <span key={row.month} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2 py-1 text-[11px]">
                <span className="text-muted-foreground">{monthName(row.month, lang).slice(0, 3)}</span>
                {row.ok === null ? (
                  <StateChip state="missing" />
                ) : row.ok ? (
                  <StateChip state="approved" label={rt(lang, "rep.pay.s01ok")} />
                ) : (
                  <StateChip state="late" label={`${rt(lang, "rep.pay.s01bad")} ${formatNumber(row.difference)}`} />
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {view === "month" && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 text-xs text-muted-foreground">
                <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.pay.employee")}</th>
                <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.pay.tckn")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.days")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.pek")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.sgkEmployee")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.withheld")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.net")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.sgkEmployer")}</th>
                <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.pay.kanun")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.incentive")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.totalCost")}</th>
                <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.costPerDay")}</th>
              </tr>
            </thead>
            <tbody>
              {(monthSlot?.employees || []).map((row, index) => (
                <tr key={`${row.name}-${index}`} className="border-t border-border">
                  <td className="px-3 py-2 text-xs text-foreground">
                    <Link to={`/declarations/${row.docId}`} className="hover:text-primary hover:underline">
                      {row.name}
                    </Link>
                    {(row.hireDate || row.exitDate || row.missingCode) && (
                      <div className="text-[10px] text-muted-foreground digits" dir="ltr">
                        {row.hireDate || "—"} → {row.exitDate || "—"}
                        {row.missingCode ? ` · EGN ${row.missingCode}` : ""}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs digits text-muted-foreground">{maskTckn(row.tckn)}</td>
                  <td className="px-3 py-2 text-end text-xs digits">{row.days || <StateChip state="missing" />}</td>
                  <td className="px-3 py-2 text-end text-xs digits">{formatNumber(row.pek)}</td>
                  <td className="px-3 py-2 text-end text-xs digits">{formatNumber(row.employeeShare)}</td>
                  <td className="px-3 py-2 text-end text-xs digits">
                    {row.incomeTax === null && row.stamp === null ? <StateChip state="missing" /> : formatNumber((row.incomeTax || 0) + (row.stamp || 0))}
                  </td>
                  <td className="px-3 py-2 text-end text-xs digits">{row.net === null ? <StateChip state="missing" /> : formatNumber(row.net)}</td>
                  <td className="px-3 py-2 text-end text-xs digits">{formatNumber(row.employerShare)}</td>
                  <td className="px-3 py-2 text-xs digits text-muted-foreground">{row.kanunNo || "—"}</td>
                  <td className="px-3 py-2 text-end text-xs digits">{formatNumber(row.incentive)}</td>
                  <td className="px-3 py-2 text-end text-xs font-medium digits">{formatNumber(row.totalCost)}</td>
                  <td className="px-3 py-2 text-end text-xs digits">{row.costPerDay === null ? <StateChip state="missing" /> : formatNumber(row.costPerDay)}</td>
                </tr>
              ))}
              {(!monthSlot?.employees || monthSlot.employees.length === 0) && (
                <tr>
                  <td colSpan={12} className="px-3 py-8 text-center text-xs text-muted-foreground">
                    {rt(lang, "rep.pay.noLines")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {view === "year" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{rt(lang, "rep.pay.value")}</span>
            <Select value={valueKey} onValueChange={setValueKey}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                {VALUES.map((value) => (
                  <SelectItem key={value} value={value}>{rt(lang, `rep.pay.${value === "cost" ? "totalCost" : value}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-xs text-muted-foreground">
                  <th className="sticky start-0 z-10 bg-muted/50 px-3 py-2 text-start font-medium min-w-44">{rt(lang, "rep.pay.employee")}</th>
                  {Array.from({ length: 12 }, (_, i) => (
                    <th key={i} className="px-2 py-2 text-end font-medium">{monthName(i + 1, lang).slice(0, 3)}</th>
                  ))}
                  <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.total")}</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr key={row.key} className="border-t border-border">
                    <td className="sticky start-0 z-10 bg-card px-3 py-2 text-xs text-foreground">{row.name}</td>
                    {Array.from({ length: 12 }, (_, i) => {
                      const cell = row.months[i + 1];
                      const value = valueOf(cell);
                      return (
                        <td key={i} className="px-2 py-2 text-end text-xs whitespace-nowrap">
                          {cell ? (
                            <span className="digits">{formatNumber(value, valueKey === "days" ? 0 : 2)}</span>
                          ) : (
                            <span className="text-muted-foreground/40">·</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-end text-xs font-medium digits">
                      {formatNumber(
                        valueKey === "days" ? row.totalDays : valueKey === "pek" ? row.totalPek : valueKey === "incentive" ? row.totalIncentive : row.totalCost,
                        valueKey === "days" ? 0 : 2
                      )}
                    </td>
                  </tr>
                ))}
                {matrix.length === 0 && (
                  <tr>
                    <td colSpan={14} className="px-3 py-8 text-center text-xs text-muted-foreground">{rt(lang, "rep.pay.noLines")}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === "card" && (
        <div className="space-y-3">
          <Select value={selectedEmployee?.key || ""} onValueChange={setEmployeeKey}>
            <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
            <SelectContent>
              {matrix.map((row) => (
                <SelectItem key={row.key} value={row.key}>{row.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedEmployee && (
            <div className="rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                <div>
                  <div className="text-sm font-semibold text-foreground">{selectedEmployee.name}</div>
                  <div className="text-[11px] text-muted-foreground digits">{maskTckn(selectedEmployee.tckn)}</div>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {rt(lang, "rep.pay.totalCost")}:{" "}
                  <span className="digits font-medium text-foreground">{formatNumber(selectedEmployee.totalCost)}</span>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 text-xs text-muted-foreground">
                    <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.month")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.days")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.pek")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.incentive")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.totalCost")}</th>
                    <th className="px-3 py-2 text-end font-medium">{rt(lang, "rep.pay.costPerDay")}</th>
                    <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.pay.kanun")}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(selectedEmployee.months).sort((a, b) => Number(a) - Number(b)).map((monthKey) => {
                    const cell = selectedEmployee.months[monthKey];
                    return (
                      <tr key={monthKey} className="border-t border-border">
                        <td className="px-3 py-2 text-xs">{monthName(Number(monthKey), lang)}</td>
                        <td className="px-3 py-2 text-end text-xs digits">{cell.days}</td>
                        <td className="px-3 py-2 text-end text-xs digits">{formatNumber(cell.pek)}</td>
                        <td className="px-3 py-2 text-end text-xs digits">{formatNumber(cell.incentive)}</td>
                        <td className="px-3 py-2 text-end text-xs digits font-medium">{formatNumber(cell.totalCost)}</td>
                        <td className="px-3 py-2 text-end text-xs digits">{cell.costPerDay === null ? "—" : formatNumber(cell.costPerDay)}</td>
                        <td className="px-3 py-2 text-xs digits text-muted-foreground">{cell.kanunNo || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </ReportShell>
  );
}