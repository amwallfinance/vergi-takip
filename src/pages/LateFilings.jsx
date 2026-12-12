import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { shortType, periodLabel } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { fetchSettings } from "@/lib/declarations";
import ReportHeader from "@/components/reports/ReportHeader";
import StateChip from "@/components/reports/StateChip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCsv, downloadPdf } from "@/lib/reportExport";
import { fmtDate } from "@/lib/reportPeriods";
import { buildLateRows, lateTotals, totalsByCompany } from "@/lib/lateFilings";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function LateFilings() {
  const { lang } = useLang();
  const [year, setYear] = useState(new Date().getFullYear());
  const [company, setCompany] = useState("all");
  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const reportRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const [companyPage, calendarPage, declPage, receiptPage, slipPage, settings] = await Promise.all([
        base44.entities.Company.filter({}, { sort: "name", limit: 200 }).catch(() => ({ items: [] })),
        base44.entities.TaxCalendar.filter({ active: true }, { limit: 100 }).catch(() => ({ items: [] })),
        base44.entities.TaxDocument
          .filter({ period_year: year, status: { $in: ["approved", "approved_with_note"] } }, { limit: 1000 })
          .catch(() => ({ items: [] })),
        base44.entities.TaxDocument
          .filter({ doc_type: "MAKBUZ", period_year: year }, { limit: 1000 })
          .catch(() => ({ items: [] })),
        base44.entities.TaxDocument
          .filter(
            { doc_type: "GIB_TAHAKKUK", period_year: year, status: { $nin: ["rejected", "superseded"] } },
            { limit: 1000 }
          )
          .catch(() => ({ items: [] })),
        fetchSettings().catch(() => ({})),
      ]);
      if (!alive) return;
      const list = companyPage.items || [];
      setCompanies(list);
      setRows(
        buildLateRows({
          companies: list,
          calendar: calendarPage.items || [],
          declarations: declPage.items || [],
          receipts: receiptPage.items || [],
          slips: slipPage.items || [],
          year,
          rate: Number(settings.monthly_late_interest_rate?.value) || 0,
        })
      );
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [year]);

  const filtered = useMemo(
    () => (company === "all" ? rows : rows.filter((row) => row.companyId === company)),
    [rows, company]
  );
  const totals = useMemo(() => lateTotals(filtered), [filtered]);
  const perCompany = useMemo(() => totalsByCompany(filtered), [filtered]);

  const exportExcel = () => {
    downloadCsv(
      `late-${year}`,
      [
        rt(lang, "rep.company"),
        rt(lang, "rep.late.declaration"),
        rt(lang, "rep.late.period"),
        rt(lang, "rep.late.deadline"),
        rt(lang, "rep.late.filed"),
        rt(lang, "rep.late.paid"),
        rt(lang, "rep.late.filing_days"),
        rt(lang, "rep.late.payment_days"),
        rt(lang, "rep.late.amount"),
        rt(lang, "rep.late.interest"),
      ],
      [
        ...filtered.map((row) => [
          row.companyName,
          shortType(row.docType),
          periodLabel({ doc_type: row.docType, period_year: row.periodYear, period_month: row.periodMonth }, lang),
          fmtDate(row.deadline),
          row.filedDate ? fmtDate(row.filedDate) : rt(lang, "rep.late.not_filed"),
          row.paidDate ? fmtDate(row.paidDate) : rt(lang, "rep.late.not_paid"),
          row.filingLate,
          row.paymentLate,
          formatNumber(row.amount),
          formatNumber(row.interest),
        ]),
        [rt(lang, "rep.year_total"), "", "", "", "", "", "", "", formatNumber(totals.amount), formatNumber(totals.interest)],
      ]
    );
  };

  const exportPdf = async () => {
    setBusy(true);
    try {
      await downloadPdf(reportRef.current, `late-${year}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ReportHeader
        title={rt(lang, "rep.late")}
        subtitle={rt(lang, "rep.late_desc")}
        onExcel={exportExcel}
        onPdf={exportPdf}
        busy={busy || loading}
      >
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{rt(lang, "rep.year")}</label>
          <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {YEARS.map((value) => <SelectItem key={value} value={String(value)}>{value}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">{rt(lang, "rep.company")}</label>
          <Select value={company} onValueChange={setCompany}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{rt(lang, "rep.all")}</SelectItem>
              {companies.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </ReportHeader>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-secondary border-t-primary" />
        </div>
      ) : (
        <div ref={reportRef} className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Summary label={rt(lang, "rep.late.amount")} value={formatNumber(totals.amount)} />
            <Summary label={rt(lang, "rep.late.interest")} value={formatNumber(totals.interest)} tone="text-destructive" />
            <Summary label={rt(lang, "rep.total")} value={String(totals.count)} />
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
              {rt(lang, "rep.late.empty")}
            </p>
          ) : (
            <>
              <div className="rounded-xl border border-border bg-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b border-border text-xs text-muted-foreground">
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.company")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.declaration")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.period")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.deadline")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.filed")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.paid")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.filing_days")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.payment_days")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.amount")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.interest")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((row) => (
                      <tr key={`${row.companyId}-${row.docType}-${row.periodMonth}`} className="border-b border-border last:border-0">
                        <td className="px-3 py-2 text-xs text-foreground">{row.companyName}</td>
                        <td className="px-3 py-2 text-xs text-foreground">{shortType(row.docType)}</td>
                        <td className="px-3 py-2 text-xs text-muted-foreground">
                          {periodLabel({ doc_type: row.docType, period_year: row.periodYear, period_month: row.periodMonth }, lang)}
                        </td>
                        <td className="px-3 py-2 text-xs digits text-muted-foreground">{fmtDate(row.deadline)}</td>
                        <td className="px-3 py-2 text-xs">
                          {row.filedDate ? (
                            <Link to={`/declarations/${row.documentId}`} className="digits text-primary hover:underline">
                              {fmtDate(row.filedDate)}
                            </Link>
                          ) : (
                            <StateChip state="missing" label={rt(lang, "rep.late.not_filed")} />
                          )}
                        </td>
                        <td className="px-3 py-2 text-xs">
                          {row.paidDate ? (
                            <Link to={`/declarations/${row.receiptId}`} className="digits text-primary hover:underline">
                              {fmtDate(row.paidDate)}
                            </Link>
                          ) : (
                            <StateChip state="missing" label={rt(lang, "rep.late.not_paid")} />
                          )}
                        </td>
                        <td className="px-3 py-2 text-xs digits text-destructive">{row.filingLate || "—"}</td>
                        <td className="px-3 py-2 text-xs digits text-destructive">{row.paymentLate || "—"}</td>
                        <td className="px-3 py-2 text-xs digits">
                          {row.documentId ? (
                            <Link to={`/declarations/${row.documentId}`} className="text-primary hover:underline">
                              {formatNumber(row.amount)}
                            </Link>
                          ) : (
                            <StateChip state="missing" />
                          )}
                        </td>
                        <td className="px-3 py-2 text-xs digits">
                          {row.interest > 0 ? formatNumber(row.interest) : <StateChip state="missing" />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-border bg-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b border-border text-xs text-muted-foreground">
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.company_total")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.total")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.amount")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.late.interest")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {perCompany.map((item) => (
                      <tr key={item.companyId} className="border-b border-border last:border-0">
                        <td className="px-3 py-2 text-xs text-foreground">{item.companyName}</td>
                        <td className="px-3 py-2 text-xs digits text-muted-foreground">{item.count}</td>
                        <td className="px-3 py-2 text-xs digits">{formatNumber(item.amount)}</td>
                        <td className="px-3 py-2 text-xs digits text-destructive">{formatNumber(item.interest)}</td>
                      </tr>
                    ))}
                    <tr className="bg-muted/30 font-medium">
                      <td className="px-3 py-2 text-xs" colSpan={2}>{rt(lang, "rep.year_total")}</td>
                      <td className="px-3 py-2 text-xs digits">{formatNumber(totals.amount)}</td>
                      <td className="px-3 py-2 text-xs digits text-destructive">{formatNumber(totals.interest)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Summary({ label, value, tone }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 text-xl font-semibold digits ${tone || "text-foreground"}`}>{value}</div>
    </div>
  );
}