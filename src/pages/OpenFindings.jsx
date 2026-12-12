import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { shortType } from "@/lib/taxTypes";
import { fetchReportSettings } from "@/lib/reportSettings";
import ReportHeader from "@/components/reports/ReportHeader";
import StateChip from "@/components/reports/StateChip";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCsv, downloadPdf } from "@/lib/reportExport";
import { buildFindings, groupFindings } from "@/lib/findingsReport";
import { dt } from "@/lib/declI18n";

const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);
const SEVERITY_TONE = { error: "text-destructive", warn: "text-traffic-amber", info: "text-muted-foreground" };
const SEVERITY_KEY = { error: "audit.error", warn: "audit.warn", info: "audit.info" };

export default function OpenFindings() {
  const { lang } = useLang();
  const [year, setYear] = useState(new Date().getFullYear());
  const [company, setCompany] = useState("all");
  const [groupMode, setGroupMode] = useState("company");
  const [companies, setCompanies] = useState([]);
  const [data, setData] = useState({ rows: [], counters: {}, corrections: [] });
  const [maxCorrections, setMaxCorrections] = useState(3);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const reportRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const [companyPage, findingsPage, docPage, settings] = await Promise.all([
        base44.entities.Company.filter({}, { sort: "name", limit: 200 }).catch(() => ({ items: [] })),
        base44.entities.AuditFinding.filter({}, { sort: "-created_date", limit: 2000 }).catch(() => ({ items: [] })),
        base44.entities.TaxDocument.filter({}, { limit: 2000 }).catch(() => ({ items: [] })),
        fetchReportSettings().catch(() => ({})),
      ]);
      if (!alive) return;
      const list = companyPage.items || [];
      setCompanies(list);
      setMaxCorrections(Number(settings.max_corrections_per_year) || 3);
      setData(
        buildFindings({
          findings: findingsPage.items || [],
          documents: docPage.items || [],
          companies: list,
          year,
        })
      );
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [year]);

  const rows = useMemo(
    () => (company === "all" ? data.rows : data.rows.filter((row) => row.companyId === company)),
    [data.rows, company]
  );
  const groups = useMemo(() => groupFindings(rows, groupMode), [rows, groupMode]);

  const exportExcel = () => {
    downloadCsv(
      `findings-${year}`,
      [
        rt(lang, "rep.company"),
        rt(lang, "rep.document"),
        rt(lang, "rep.f.rule"),
        rt(lang, "rep.f.severity"),
        rt(lang, "rep.f.message"),
        rt(lang, "rep.f.age"),
        rt(lang, "rep.f.status"),
      ],
      rows.map((row) => [
        row.companyName,
        shortType(row.docType),
        row.ruleCode,
        row.severity,
        row.message,
        row.age,
        row.status === "open" ? rt(lang, "rep.f.open") : rt(lang, "rep.f.resolved"),
      ])
    );
  };

  const exportPdf = async () => {
    setBusy(true);
    try {
      await downloadPdf(reportRef.current, `findings-${year}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ReportHeader
        title={rt(lang, "rep.findings")}
        subtitle={rt(lang, "rep.findings_desc")}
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
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={groupMode === "company" ? "default" : "outline"}
            onClick={() => setGroupMode("company")}
          >
            {rt(lang, "rep.f.group_company")}
          </Button>
          <Button
            size="sm"
            variant={groupMode === "rule" ? "default" : "outline"}
            onClick={() => setGroupMode("rule")}
          >
            {rt(lang, "rep.f.group_rule")}
          </Button>
        </div>
      </ReportHeader>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-secondary border-t-primary" />
        </div>
      ) : (
        <div ref={reportRef} className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Summary label={rt(lang, "rep.f.open_errors")} value={data.counters.openErrors} tone="text-destructive" />
            <Summary label={rt(lang, "rep.f.open_warnings")} value={data.counters.openWarnings} tone="text-traffic-amber" />
            <Summary label={rt(lang, "rep.f.resolved_month")} value={data.counters.resolvedThisMonth} tone="text-traffic-green" />
          </div>

          {groups.length === 0 ? (
            <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
              {rt(lang, "rep.f.empty")}
            </p>
          ) : (
            groups.map((group) => (
              <div key={group.key || "none"} className="rounded-xl border border-border bg-card overflow-x-auto">
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                  <h2 className="text-sm font-semibold text-foreground">
                    {groupMode === "rule" ? group.label : group.label || rt(lang, "rep.no_data")}
                  </h2>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-destructive digits">{group.errors}</span>
                    <span className="text-traffic-amber digits">{group.warnings}</span>
                  </div>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 text-xs text-muted-foreground">
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.company")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.document")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.f.rule")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.f.severity")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.f.message")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.f.age")}</th>
                      <th className="px-3 py-2 text-start font-medium">{rt(lang, "rep.f.status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr key={row.id} className="border-t border-border">
                        <td className="px-3 py-2 text-xs text-foreground">{row.companyName}</td>
                        <td className="px-3 py-2 text-xs">
                          <Link to={`/declarations/${row.documentId}`} className="text-primary hover:underline">
                            {shortType(row.docType)}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-xs digits text-muted-foreground">{row.ruleCode}</td>
                        <td className={`px-3 py-2 text-xs font-medium ${SEVERITY_TONE[row.severity] || ""}`}>
                          {dt(lang, SEVERITY_KEY[row.severity] || "audit.info")}
                        </td>
                        <td className="px-3 py-2 text-xs text-foreground max-w-md">{row.message}</td>
                        <td className="px-3 py-2 text-xs digits text-muted-foreground">{row.age}</td>
                        <td className="px-3 py-2 text-xs">
                          <StateChip state={row.status === "open" ? "open" : "resolved"} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))
          )}

          <div className="rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-2.5">
              <h2 className="text-sm font-semibold text-foreground">{rt(lang, "rep.f.corrections")}</h2>
              <p className="text-[11px] text-muted-foreground">{rt(lang, "rep.f.corrections_hint")}</p>
            </div>
            {data.corrections.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">{rt(lang, "rep.no_data")}</p>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {data.corrections.map((item) => (
                    <tr key={item.companyId} className="border-b border-border last:border-0">
                      <td className="px-4 py-2 text-xs text-foreground">{item.companyName}</td>
                      <td className="px-4 py-2 text-xs digits text-muted-foreground">{item.count}</td>
                      <td className="px-4 py-2 text-xs">
                        {item.count > maxCorrections ? (
                          <StateChip state="late" label={rt(lang, "rep.f.over_limit")} />
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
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