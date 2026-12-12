import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { mt } from "@/lib/mizanUi";
import { monthName } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { downloadCsv } from "@/lib/reportExport";
import { loadMizanContext } from "@/lib/mizanContext";
import { buildMizan, mizanIntegrity } from "@/lib/mizan";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import MizanTree from "@/components/mizan/MizanTree";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function MizanView() {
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
        const docs = ctx.mizanDocs.filter((doc) => doc.company === item.id);
        const at = (y, m) => {
          const doc = docs.find((entry) => Number(entry.period_year) === Number(y) && Number(entry.period_month) === Number(m));
          return doc ? { doc, mizan: buildMizan(ctx.mizanLinesByDoc.get(doc.id) || []) } : null;
        };
        const current = at(year, month);
        const previous = month === 1 ? at(year - 1, 12) : at(year, month - 1);
        return {
          company: item,
          doc: current?.doc || null,
          mizan: current?.mizan || null,
          previous: previous?.mizan || null,
          integrity: current?.mizan ? mizanIntegrity(current.mizan) : [],
        };
      })
      .filter((section) => section.doc);
  }, [ctx, targets, year, month]);

  const exportExcel = () => {
    const rows = [];
    sections.forEach((section) => {
      (section.mizan?.accounts || []).forEach((account) => {
        const before = section.previous?.byCode?.get(account.code)?.balance ?? null;
        const change = before === null ? null : account.balance - before;
        rows.push([
          account.code,
          account.name,
          before === null ? "" : formatNumber(before),
          formatNumber(account.balance),
          change === null ? "" : formatNumber(change),
        ]);
      });
    });
    downloadCsv(
      `mizan-${year}-${month}`,
      [mt(lang, "view.account"), mt(lang, "view.name"), mt(lang, "view.prev"), mt(lang, "view.current"), mt(lang, "view.change")],
      rows
    );
  };

  return (
    <ReportShell
      title={mt(lang, "nav.view")}
      subtitle={mt(lang, "nav.viewDesc")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`mizan-${year}-${month}`}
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
                {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => (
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
          <div key={section.company.id} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-foreground">{section.company.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span>
                  {monthName(month, lang)} {year} · {section.doc.mizan_basis === "monthly" ? mt(lang, "upload.monthly") : mt(lang, "upload.cumulative")}
                </span>
                <span>·</span>
                <span className="digits">
                  {section.mizan.accounts.length} {mt(lang, "view.account")}
                </span>
                {section.integrity.length > 0 && (
                  <span className="text-destructive">
                    {section.integrity.length} {mt(lang, "integrity.title")}
                  </span>
                )}
              </div>
            </div>
            <MizanTree mizan={section.mizan} previous={section.previous} lang={lang} />
          </div>
        ))
      )}
    </ReportShell>
  );
}