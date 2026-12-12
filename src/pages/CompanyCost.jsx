import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildStateMatrix } from "@/lib/statePayable";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import StateCostTable from "@/components/reports/StateCostTable";
import StateCostSplit from "@/components/reports/StateCostSplit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);
const STATE_DOT = { paid: "bg-traffic-green", late: "bg-destructive", unpaid: "bg-muted-foreground/40" };

export default function CompanyCost() {
  const { lang } = useLang();
  const [year, setYear] = useState(new Date().getFullYear());
  const [company, setCompany] = useState("all");
  const [query, setQuery] = useState("");
  const [basis, setBasis] = useState("period");
  const [kdvIncluded, setKdvIncluded] = useState(true);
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
  const needle = query.trim().toLocaleLowerCase("tr");
  const searched = needle
    ? companies.filter((item) => (item.name || "").toLocaleLowerCase("tr").includes(needle))
    : companies;
  const targets = company === "all" ? searched : companies.filter((item) => item.id === company);

  const matrices = useMemo(
    () =>
      targets.map((item) => ({
        company: item,
        ...buildStateMatrix({
          docs: (ctx?.docs || []).filter((doc) => doc.company === item.id),
          fieldsByDoc: ctx?.fieldsByDoc,
          linesByDoc: ctx?.linesByDoc,
          receipts: (ctx?.receipts || []).filter((receipt) => receipt.company === item.id),
          calendar: ctx?.calendar || [],
          sgkRates: ctx?.sgkRates || [],
          taxSettings: ctx?.taxSettings || {},
          tesvikRules: ctx?.tesvikRules || [],
          year,
          basis,
          kdvIncluded,
        }),
      })),
    [ctx, targets, year, basis, kdvIncluded]
  );

  const exportExcel = () => {
    const matrix = matrices[0];
    if (!matrix) return;
    const label = (key) => rt(lang, `rep.state.${key}`);
    downloadCsv(
      `state-payable-${year}`,
      [
        rt(lang, "rep.row"),
        ...Array.from({ length: 12 }, (_, i) => monthName(i + 1, lang)),
        rt(lang, "rep.total"),
        rt(lang, "rep.cost.average"),
      ],
      [
        ...matrix.rows.map((row) => [
          label(row.key),
          ...row.cells.map((cell) => (cell ? formatNumber(cell.value) : "")),
          formatNumber(row.total),
          row.average === null ? "" : formatNumber(row.average),
        ]),
        [
          rt(lang, "rep.state.total"),
          ...matrix.monthlyTotal.map((value) => formatNumber(value)),
          formatNumber(matrix.totals.total),
          matrix.totals.average === null ? "" : formatNumber(matrix.totals.average),
        ],
        [rt(lang, "rep.state.paid"), ...matrix.monthlyPaid.map((value) => formatNumber(value)), formatNumber(matrix.totals.paid), ""],
        [
          rt(lang, "rep.state.remaining"),
          ...matrix.monthlyRemaining.map((value) => formatNumber(value)),
          formatNumber(matrix.totals.remaining),
          "",
        ],
      ]
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r2")}
      subtitle={rt(lang, "rep.state.note")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`state-payable-${year}`}
      filters={
        <>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">{rt(lang, "rep.companySearch")}</label>
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={rt(lang, "rep.companySearch")}
              className="h-9 w-44"
            />
          </div>
          <ReportFilters companies={searched} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant={basis === "period" ? "default" : "outline"} onClick={() => setBasis("period")}>
              {rt(lang, "rep.cost.byPeriod")}
            </Button>
            <Button size="sm" variant={basis === "payment" ? "default" : "outline"} onClick={() => setBasis("payment")}>
              {rt(lang, "rep.state.byDue")}
            </Button>
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant={kdvIncluded ? "default" : "outline"} onClick={() => setKdvIncluded(true)}>
              {rt(lang, "rep.state.kdvIncluded")}
            </Button>
            <Button size="sm" variant={!kdvIncluded ? "default" : "outline"} onClick={() => setKdvIncluded(false)}>
              {rt(lang, "rep.state.kdvExcluded")}
            </Button>
          </div>
        </>
      }
    >
      {targets.length === 0 && (
        <p className="text-center text-xs text-muted-foreground">{rt(lang, "rep.noMatch")}</p>
      )}
      {matrices.map((matrix) => (
        <div key={matrix.company.id} className="space-y-3">
          <h2 className="font-display text-sm font-semibold text-foreground">{matrix.company.name}</h2>
          <StateCostTable matrix={matrix} lang={lang} kdvIncluded={kdvIncluded} />
          <StateCostSplit split={matrix.split} lang={lang} />
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            {["paid", "unpaid", "late"].map((state) => (
              <span key={state} className="inline-flex items-center gap-1">
                <span className={cn("h-1.5 w-1.5 rounded-full", STATE_DOT[state])} />
                {rt(lang, `rep.cell.${state}`)}
              </span>
            ))}
          </div>
        </div>
      ))}
    </ReportShell>
  );
}