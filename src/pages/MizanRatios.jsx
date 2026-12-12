import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { mt } from "@/lib/mizanUi";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { downloadCsv } from "@/lib/reportExport";
import { loadMizanContext } from "@/lib/mizanContext";
import { buildMizan, mizanRatios, mizanRiskFlags, RATIO_KEYS } from "@/lib/mizan";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import MizanRatioCards from "@/components/mizan/MizanRatioCards";
import MizanRatioTrend from "@/components/mizan/MizanRatioTrend";
import MizanRiskList from "@/components/mizan/MizanRiskList";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

export default function MizanRatios() {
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

  const sections = useMemo(() => {
    if (!ctx) return [];
    return targets
      .map((item) => {
        const mizanDocs = ctx.mizanDocs.filter((doc) => doc.company === item.id);
        const at = (y, m) => {
          const doc = mizanDocs.find((entry) => Number(entry.period_year) === Number(y) && Number(entry.period_month) === Number(m));
          return doc ? buildMizan(ctx.mizanLinesByDoc.get(doc.id) || []) : null;
        };
        const series = MONTHS.map((index) => {
          const mizan = at(year, index);
          if (!mizan) return null;
          const ratios = mizanRatios(mizan);
          return { month: index, name: monthName(index, lang).slice(0, 3), ...ratios };
        }).filter(Boolean);
        const current = at(year, month) || (series.length ? at(year, series[series.length - 1].month) : null);
        const flags = current
          ? mizanRiskFlags({
              mizan: current,
              previousMonths: [at(year, month - 2), at(year, month - 1)].filter(Boolean),
              settings: ctx.reportSettings || {},
              prevYearMizan: at(year - 1, month),
            })
          : [];
        return { company: item, series, ratios: current ? mizanRatios(current) : {}, flags };
      })
      .filter((section) => section.series.length);
  }, [ctx, targets, year, month, lang]);

  const exportExcel = () => {
    const rows = [];
    sections.forEach((section) => {
      section.series.forEach((point) => {
        rows.push([section.company.name, point.name, ...RATIO_KEYS.map((key) => (point[key] === null ? "" : formatNumber(point[key], 2)))]);
      });
    });
    downloadCsv(`mizan-ratios-${year}`, [mt(lang, "upload.company"), mt(lang, "view.month"), ...RATIO_KEYS.map((key) => key)], rows);
  };

  return (
    <ReportShell
      title={mt(lang, "nav.ratios")}
      subtitle={mt(lang, "ratios.sub")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`mizan-ratios-${year}-${month}`}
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
        <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">{mt(lang, "view.empty")}</p>
      ) : (
        sections.map((section) => (
          <div key={section.company.id} className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-foreground">{section.company.name}</h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground digits">
                <span>
                  {mt(lang, "ratios.sales")}: {formatNumber(section.ratios.sales)}
                </span>
                <span>
                  {mt(lang, "ratios.profit")}: {formatNumber(section.ratios.profit)}
                </span>
                <span>
                  {mt(lang, "ratios.assets")}: {formatNumber(section.ratios.assets)}
                </span>
                <span>
                  {mt(lang, "ratios.equity")}: {formatNumber(section.ratios.equity)}
                </span>
              </div>
            </div>

            <MizanRatioCards ratios={section.ratios} lang={lang} />

            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <MizanRatioTrend series={section.series} kind="ratio" lang={lang} />
              <MizanRatioTrend series={section.series} kind="percent" lang={lang} />
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground">
                {mt(lang, "risk.title")} · {monthName(month, lang)}
              </h3>
              <MizanRiskList flags={section.flags} lang={lang} />
              <p className="text-[10px] text-muted-foreground">{mt(lang, "risk.thresholds")}</p>
            </div>
          </div>
        ))
      )}
    </ReportShell>
  );
}