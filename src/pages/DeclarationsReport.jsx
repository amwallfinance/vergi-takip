import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName, shortType } from "@/lib/taxTypes";
import { formatNumber } from "@/lib/format";
import { loadReportContext } from "@/lib/reportContext";
import { buildKdv1, buildKdv2, buildMuhsgk, buildGecici, buildKurumlar } from "@/lib/declarationReports";
import { buildSgkReport } from "@/lib/sgkReport";
import { listWorkplaces } from "@/lib/workplace";
import { downloadCsv } from "@/lib/reportExport";
import ReportShell from "@/components/reports/ReportShell";
import ReportFilters from "@/components/reports/ReportFilters";
import MatrixTable from "@/components/reports/MatrixTable";
import DevredenKpiCard from "@/components/reports/DevredenKpiCard";
import { buildDevredenCard } from "@/lib/devredenCard";
import SgkMatrix from "@/components/reports/SgkMatrix";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const TABS = ["kdv1", "kdv2", "muhsgk", "sgk", "gecici", "kurumlar"];
const YEARS = [0, 1, 2, 3].map((offset) => new Date().getFullYear() - offset);

export default function DeclarationsReport() {
  const { lang } = useLang();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [company, setCompany] = useState("all");
  const [tab, setTab] = useState("kdv1");
  const [workplace, setWorkplace] = useState("all");
  const [workplaces, setWorkplaces] = useState([]);
  const [findings, setFindings] = useState([]);
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadReportContext({ years: [year, year - 1, year - 2] }).then((data) => {
      if (!alive) return;
      setCtx(data);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [year]);

  // The workplaces of the selected company feed the SGK tab's workplace filter.
  useEffect(() => {
    if (company === "all") {
      setWorkplaces([]);
      return;
    }
    let alive = true;
    listWorkplaces(company)
      .then((list) => {
        if (alive) setWorkplaces(list);
      })
      .catch(() => {
        if (alive) setWorkplaces([]);
      });
    return () => {
      alive = false;
    };
  }, [company]);

  // The stored SGK findings, so a reconciliation status opens its finding.
  useEffect(() => {
    if (tab !== "sgk") return;
    let alive = true;
    base44.entities.AuditFinding.filter(
      { period_year: year, rule_code: { $in: ["H01", "H05", "H06"] } },
      { limit: 500 }
    )
      .then((page) => {
        if (alive) setFindings(page.items || []);
      })
      .catch(() => {
        if (alive) setFindings([]);
      });
    return () => {
      alive = false;
    };
  }, [year, tab]);

  const companies = ctx?.companies || [];
  const targets = company === "all" ? companies : companies.filter((item) => item.id === company);

  const labelOf = (key) => (key === "__row" ? rt(lang, "rep.row") : rt(lang, `rep.k.${key}`));

  const columnLabel = (column) => {
    if (tab === "gecici") return `${column.label}. ${rt(lang, "rep.quarter")}`;
    if (tab === "kurumlar") return String(column.label);
    return monthName(column.key, lang);
  };

  const buildFor = (companyId) => {
    const docs = (ctx?.docs || []).filter((doc) => doc.company === companyId);
    const base = { docs, fieldsByDoc: ctx?.fieldsByDoc, year };
    if (tab === "kdv1") return buildKdv1(base);
    if (tab === "kdv2") return buildKdv2(base);
    if (tab === "muhsgk")
      return buildMuhsgk({
        ...base,
        linesByDoc: ctx?.linesByDoc,
        sgkRates: ctx?.sgkRates,
        taxSettings: ctx?.taxSettings,
      });
    if (tab === "sgk")
      return buildSgkReport({
        ...base,
        linesByDoc: ctx?.linesByDoc,
        sgkRates: ctx?.sgkRates,
        taxSettings: ctx?.taxSettings,
        workplace: company === "all" ? "all" : workplace,
        companyId: companyId,
        findings,
      });
    if (tab === "gecici") return buildGecici(base);
    if (tab === "kurumlar") return buildKurumlar({ ...base, years: [year, year - 1, year - 2] });
    return null;
  };

  const matrices = useMemo(
    () => targets.map((item) => ({ company: item, ...buildFor(item.id) })),
    [ctx, tab, targets, year, workplace, findings]
  );

  // The KDV 1 tab opens on the carried-forward VAT card of the selected company.
  const kdv1Cards = useMemo(() => {
    if (tab !== "kdv1") return [];
    return targets
      .map((item) => ({
        company: item,
        card: buildDevredenCard({
          docs: ctx?.docs || [],
          fieldsByDoc: ctx?.fieldsByDoc,
          linesByDoc: ctx?.linesByDoc,
          companyId: item.id,
          year,
        }),
      }))
      .filter((entry) => entry.card)
      .sort((a, b) => b.card.devreden - a.card.devreden);
  }, [ctx, tab, targets, year]);

  const exportExcel = () => {
    const matrix = matrices[0];
    if (!matrix) return;
    if (tab === "sgk") {
      downloadCsv(
        `${tab}-${year}`,
        [rt(lang, "rep.row"), ...matrix.columns.map(columnLabel), rt(lang, "rep.total")],
        matrix.rows.map((row) => {
          const values = row.cells.map((cell) => {
            if (row.kind === "status") return cell.status === null ? "" : cell.status ? rt(lang, "rep.sgk.ok") : rt(lang, "rep.sgk.diff");
            if (row.kind === "docs") return (cell.missing || []).map((code) => shortType(code)).join(", ");
            return cell.value == null ? "" : formatNumber(cell.value);
          });
          return [labelOf(row.key), ...values, ""];
        })
      );
      return;
    }
    downloadCsv(
      `${tab}-${year}`,
      [rt(lang, "rep.row"), ...matrix.columns.map(columnLabel), rt(lang, "rep.total")],
      matrix.rows.map((row) => {
        const values = row.cells.map((cell) => (cell?.value == null ? rt(lang, "rep.missing") : formatNumber(cell.value)));
        const total = row.cells.reduce((sum, cell) => sum + (cell?.value || 0), 0);
        return [labelOf(row.key), ...values, formatNumber(total)];
      })
    );
  };

  return (
    <ReportShell
      title={rt(lang, "rep.r1")}
      subtitle={rt(lang, "rep.subtitle")}
      loading={loading}
      onExcel={exportExcel}
      pdfName={`declarations-${tab}-${year}`}
      filters={
        <>
          <ReportFilters
            companies={companies}
            company={company}
            onCompany={(id) => {
              setCompany(id);
              setWorkplace("all");
            }}
            year={year}
            onYear={setYear}
            years={YEARS}
          />
          {tab === "sgk" && company !== "all" && workplaces.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{rt(lang, "rep.sgk.workplace")}</label>
              <Select value={workplace} onValueChange={setWorkplace}>
                <SelectTrigger className="h-9 w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{rt(lang, "rep.all")}</SelectItem>
                  {workplaces.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.unvan || item.sicil_no_digits}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            {TABS.map((item) => (
              <Button
                key={item}
                size="sm"
                variant={tab === item ? "default" : "outline"}
                onClick={() => setTab(item)}
              >
                {rt(lang, `rep.tab.${item}`)}
              </Button>
            ))}
          </div>
        </>
      }
    >
      {targets.length === 0 && (
        <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {rt(lang, "rep.none")}
        </p>
      )}

      {tab === "kdv1" && kdv1Cards.length > 0 && (
        company === "all" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {kdv1Cards.map((entry) => (
              <DevredenKpiCard key={entry.company.id} card={entry.card} lang={lang} compact />
            ))}
          </div>
        ) : (
          <DevredenKpiCard card={kdv1Cards[0].card} lang={lang} />
        )
      )}

      {matrices.map((matrix) => (
        <div key={matrix.company.id} className="space-y-3">
          {company === "all" && (
            <h2 className="font-display text-sm font-semibold text-foreground">{matrix.company.name}</h2>
          )}
          {tab === "sgk" ? (
            <SgkMatrix
              title={rt(lang, "rep.sgk.title")}
              subtitle={rt(lang, "rep.sgk.sub")}
              year={year}
              lang={lang}
              columns={matrix.columns}
              rows={matrix.rows}
            />
          ) : (
            <MatrixTable
              columns={matrix.columns}
              rows={matrix.rows}
              labelOf={labelOf}
              columnLabel={columnLabel}
            />
          )}
          {tab === "kdv1" && matrix.carriedOut?.some((point) => point.value !== null) && (
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-xs font-semibold text-muted-foreground">{rt(lang, "rep.dv.chart")}</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={matrix.carriedOut.map((point) => ({ ...point, name: monthName(point.month, lang) }))}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={70} />
                    <Tooltip formatter={(value) => formatNumber(value)} />
                    <Line type="monotone" dataKey="value" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      ))}

    </ReportShell>
  );
}