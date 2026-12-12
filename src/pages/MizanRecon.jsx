import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { mt } from "@/lib/mizanUi";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { downloadCsv } from "@/lib/reportExport";
import { loadMizanContext } from "@/lib/mizanContext";
import { buildMizan, mizanRecon } from "@/lib/mizan";
import { buildPayroll } from "@/lib/payrollReport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import MizanReconTable from "@/components/mizan/MizanReconTable";
import MizanReconGrid from "@/components/mizan/MizanReconGrid";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

export default function MizanRecon() {
  const { lang } = useLang();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [company, setCompany] = useState("all");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadMizanContext({ year, companyId: company }).then((data) => {
      if (!alive) return;
      setCtx(data);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [year, company]);

  const companies = ctx?.companies || [];
  const targets = company === "all" ? companies : companies.filter((item) => item.id === company);
  const tolerance = Number(ctx?.reportSettings?.mizan_recon_tolerance_tl ?? 1);

  // Every month of the year for every company: the mizan of the month and of the
  // month before, reconciled with that month's declarations and payroll.
  const sections = useMemo(() => {
    if (!ctx) return [];
    return targets
      .map((item) => {
        const mizanDocs = ctx.mizanDocs.filter((doc) => doc.company === item.id);
        const docs = ctx.docs.filter((doc) => doc.company === item.id);
        const payrollMonths = buildPayroll({
          docs,
          linesByDoc: ctx.linesByDoc,
          fieldsByDoc: ctx.fieldsByDoc,
          sgkRates: ctx.sgkRates,
          taxSettings: ctx.taxSettings,
          tesvikRules: ctx.tesvikRules,
          year,
        });
        const at = (y, m) => {
          const doc = mizanDocs.find((entry) => Number(entry.period_year) === Number(y) && Number(entry.period_month) === Number(m));
          return doc ? { doc, mizan: buildMizan(ctx.mizanLinesByDoc.get(doc.id) || []) } : null;
        };
        const months = {};
        MONTHS.forEach((index) => {
          const current = at(year, index);
          if (!current) {
            months[index] = null;
            return;
          }
          const previous = index === 1 ? at(year - 1, 12) : at(year, index - 1);
          months[index] = mizanRecon({
            mizan: current.mizan,
            previous: previous?.mizan || null,
            basis: current.doc.mizan_basis,
            docs,
            fieldsByDoc: ctx.fieldsByDoc,
            payrollMonths,
            tolerance,
            year,
            month: index,
            mizanDocId: current.doc.id,
          });
        });
        return { company: item, months };
      })
      .filter((section) => Object.values(section.months).some(Boolean));
  }, [ctx, targets, year, tolerance]);

  const currentRows = sections.map((section) => ({
    company: section.company,
    rows: section.months[month] || [],
  }));

  const gridOf = (section) => {
    const codes = [];
    const seen = new Set();
    MONTHS.forEach((index) => {
      (section.months[index] || []).forEach((row) => {
        if (seen.has(row.code)) return;
        seen.add(row.code);
        codes.push({ code: row.code, title_tr: row.title_tr });
      });
    });
    return codes.map((rule) => ({
      code: rule.code,
      title_tr: rule.title_tr,
      cells: MONTHS.map((index) => {
        const row = (section.months[index] || []).find((item) => item.code === rule.code);
        return { month: index, status: row?.status || null, difference: row?.difference ?? null };
      }),
    }));
  };

  const exportExcel = () => {
    const rows = [];
    currentRows.forEach((section) => {
      section.rows.forEach((row) => {
        rows.push([
          section.company.name,
          row.code,
          row.mizanValue === null ? "" : formatNumber(row.mizanValue),
          row.declValue === null ? "" : formatNumber(row.declValue),
          row.difference === null ? "" : formatNumber(row.difference),
          row.status === "ok" ? mt(lang, "recon.ok") : row.status === "diff" ? mt(lang, "recon.diffStatus") : mt(lang, "recon.missing"),
        ]);
      });
    });
    downloadCsv(
      `mizan-recon-${year}-${month}`,
      [mt(lang, "upload.company"), mt(lang, "recon.rule"), mt(lang, "recon.mizan"), mt(lang, "recon.decl"), mt(lang, "recon.diff"), mt(lang, "recon.status")],
      rows
    );
  };

  return (
    <ReportShell
      title={mt(lang, "nav.recon")}
      subtitle={mt(lang, "recon.sub")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`mizan-recon-${year}-${month}`}
      filters={
        <>
          <ReportFilters companies={companies} company={company} onCompany={setCompany} year={year} onYear={setYear} years={YEARS} />
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">{mt(lang, "view.month")}</label>
            <Select value={String(month)} onValueChange={(value) => setMonth(Number(value))}>
              <SelectTrigger className="h-9 w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((item) => (
                  <SelectItem key={item} value={String(item)}>
                    {monthName(item, lang)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      }
    >
      {sections.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">{mt(lang, "recon.empty")}</p>
      ) : (
        sections.map((section, index) => (
          <div key={section.company.id} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-foreground">{section.company.name}</h2>
              <span className="text-[11px] text-muted-foreground">
                {monthName(month, lang)} {year}
              </span>
            </div>
            <MizanReconTable
              rows={currentRows[index].rows}
              lang={lang}
              mizanDocId={section.months[month]?.[0]?.mizanDocId || null}
            />
            <MizanReconGrid rows={gridOf(section)} lang={lang} month={month} onMonth={setMonth} />
          </div>
        ))
      )}
    </ReportShell>
  );
}