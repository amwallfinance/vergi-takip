import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { rt } from "@/lib/reportsI18n";
import { monthName, periodLabel, shortType } from "@/lib/taxTypes";
import { loadReportContext } from "@/lib/reportContext";
import { buildStateMatrix } from "@/lib/statePayable";
import { buildDevredenCard } from "@/lib/devredenCard";
import { downloadCsv, downloadPdf } from "@/lib/reportExport";
import { docState, MONTH_INITIALS } from "@/lib/overviewUi";
import OverviewHeader from "@/components/overview/OverviewHeader";
import OverviewSkeleton from "@/components/overview/OverviewSkeleton";
import KpiGrid from "@/components/overview/KpiGrid";
import SectionCard from "@/components/overview/SectionCard";
import BoardMatrix from "@/components/overview/BoardMatrix";
import PaymentsChart from "@/components/overview/PaymentsChart";
import UpcomingPayments from "@/components/overview/UpcomingPayments";
import RecentUploads from "@/components/overview/RecentUploads";
import AttentionList from "@/components/overview/AttentionList";
import {
  cellState,
  columnPeriod,
  daysBetween,
  dueColumns,
  findDeclaration,
  fmtDate,
  periodDeadline,
  upcomingDue,
} from "@/lib/reportPeriods";

const STATE_KEY = {
  approved: "rep.board.approved",
  draft: "rep.board.draft",
  needs_type: "rep.board.needs_type",
  missing: "rep.missing",
  late: "rep.board.late",
  na: "rep.missing",
};

// Which payment obligation a declaration deadline feeds, when one is on file.
const OBLIGATION_OF = {
  KDV1: "kdv",
  KDV2: "kdv",
  MUHSGK: "muhtasar",
  SGK_HIZMET: "sgk",
  SGK_TAHAKKUK: "sgk",
  KURUM_GECICI: "gecici_vergi",
  GELIR_GECICI: "gecici_vergi",
};

const annualRelevant = (company, docType) => {
  if (docType === "KURUMLAR") return company.company_type === "kurumlar";
  if (docType === "GELIR") return company.company_type !== "kurumlar";
  return true;
};

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export default function ComplianceBoard() {
  const { lang } = useLang();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [company, setCompany] = useState("all");
  const [companies, setCompanies] = useState([]);
  const [calendar, setCalendar] = useState([]);
  const [docs, setDocs] = useState([]);
  const [findings, setFindings] = useState([]);
  const [obligations, setObligations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ctx, setCtx] = useState(null);
  const [ctxLoading, setCtxLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const reportRef = useRef(null);

  // 1) The board itself: every document of the period, whatever its status.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      const [companyPage, calendarPage, docPage, findingPage, obligationPage] = await Promise.all([
        base44.entities.Company.filter({}, { sort: "name", limit: 200 }).catch(() => ({ items: [] })),
        base44.entities.TaxCalendar.filter({ active: true }, { limit: 100 }).catch(() => ({ items: [] })),
        base44.entities.TaxDocument.filter(
          {
            period_year: { $in: [year - 1, year, year + 1] },
            status: { $nin: ["rejected", "superseded"] },
          },
          { limit: 1000 }
        ).catch(() => ({ items: [] })),
        base44.entities.AuditFinding.filter({ status: "open" }, { limit: 500 }).catch(() => ({ items: [] })),
        base44.entities.TaxObligation
          .filter({ status: { $in: ["pending", "partial"] } }, { sort: "due_date", limit: 500 })
          .catch(() => ({ items: [] })),
      ]);
      if (!alive) return;
      setCompanies(companyPage.items || []);
      setCalendar(calendarPage.items || []);
      setDocs(docPage.items || []);
      setFindings(findingPage.items || []);
      setObligations(obligationPage.items || []);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [year]);

  // 2) The money: approved declarations, their read boxes and the rate records.
  useEffect(() => {
    let alive = true;
    setCtxLoading(true);
    loadReportContext({ years: [year - 1, year] })
      .then((data) => {
        if (!alive) return;
        setCtx(data);
        setCtxLoading(false);
      })
      .catch(() => {
        if (alive) setCtxLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [year]);

  const companyMap = useMemo(() => new Map(companies.map((item) => [item.id, item.name])), [companies]);

  const scopeCompanies = useMemo(
    () => (company === "all" ? companies : companies.filter((item) => item.id === company)),
    [companies, company]
  );

  // The two SGK documents are not declarations of the calendar: they always get
  // a column, timed on the MUHSGK filing deadline when the calendar has one.
  const sgkColumns = useMemo(() => {
    const rule = calendar.find((item) => item.doc_type === "MUHSGK" && item.active !== false);
    const timing = rule
      ? { periodicity: "monthly", offset_months: rule.offset_months, due_day: rule.due_day }
      : { periodicity: "monthly" };
    const existing = new Set(calendar.map((item) => item.doc_type));
    return [
      { id: "sgk_hizmet", doc_type: "SGK_HIZMET", title_tr: "Sigortalı Hizmet Listesi" },
      { id: "sgk_tahakkuk", doc_type: "SGK_TAHAKKUK", title_tr: "SGK Tahakkuk Fişi" },
    ]
      .filter((column) => !existing.has(column.doc_type))
      .map((column) => ({ ...column, ...timing }));
  }, [calendar]);

  const columns = useMemo(
    () => [...dueColumns(calendar, month), ...sgkColumns],
    [calendar, month, sgkColumns]
  );

  const rows = useMemo(
    () =>
      scopeCompanies.map((item) => {
        const cells = columns.map((column) => {
          if (!annualRelevant(item, column.doc_type)) {
            return { column, state: "na", doc: null, deadline: null };
          }
          const period = columnPeriod(column, year, month);
          const doc = findDeclaration(docs, {
            company: item.id,
            docType: column.doc_type,
            periodYear: period.period_year,
            periodMonth: period.period_month,
          });
          const deadline = column.due_day
            ? periodDeadline(column, period.period_year, period.period_month)
            : null;
          return { column, doc, deadline, state: cellState(doc, deadline, now) };
        });
        const relevant = cells.filter((cell) => cell.state !== "na");
        return {
          company: item,
          cells,
          approvedCount: relevant.filter((cell) => cell.state === "approved").length,
        };
      }),
    [scopeCompanies, columns, docs, year, month]
  );

  // A single company is shown by declaration type instead of by company.
  const typeRows = useMemo(
    () =>
      company === "all"
        ? null
        : (rows[0]?.cells || []).filter((cell) => cell.state !== "na"),
    [company, rows]
  );

  // Amount already accrued for a deadline, when a payment obligation exists.
  const obligationMap = useMemo(() => {
    const map = new Map();
    obligations.forEach((item) => {
      const key = `${item.company}|${item.obligation_type}|${Number(item.period_year)}|${Number(item.period_month) || 0}`;
      const entry = map.get(key) || { amount: 0 };
      entry.amount += num(item.amount_due) + num(item.penalty_amount) - num(item.paid_amount);
      map.set(key, entry);
    });
    return map;
  }, [obligations]);

  const dueItems = useMemo(() => {
    const upcoming = upcomingDue(calendar, now, 10);
    const items = [];
    upcoming.forEach((entry) => {
      scopeCompanies.forEach((item) => {
        if (!annualRelevant(item, entry.rule.doc_type)) return;
        const doc = findDeclaration(docs, {
          company: item.id,
          docType: entry.rule.doc_type,
          periodYear: entry.periodYear,
          periodMonth: entry.periodMonth,
        });
        const obligationType = OBLIGATION_OF[entry.rule.doc_type] || null;
        const accrued = obligationType
          ? obligationMap.get(
              `${item.id}|${obligationType}|${Number(entry.periodYear)}|${Number(entry.periodMonth) || 0}`
            )
          : null;
        items.push({
          key: `${item.id}-${entry.rule.doc_type}-${entry.date.toISOString()}`,
          companyId: item.id,
          companyName: item.name,
          docType: entry.rule.doc_type,
          periodLabel: periodLabel(
            {
              doc_type: entry.rule.doc_type,
              period_year: entry.periodYear,
              period_month: entry.periodMonth,
            },
            lang
          ),
          date: entry.date,
          deadlineLabel: fmtDate(entry.date),
          days: daysBetween(new Date(now.getFullYear(), now.getMonth(), now.getDate()), entry.date),
          state: cellState(doc, entry.date, now),
          docId: doc?.id || null,
          amount: accrued ? accrued.amount : null,
        });
      });
    });
    return items;
  }, [calendar, scopeCompanies, docs, lang, obligationMap]);

  const dueKpi = useMemo(() => {
    const total = dueItems.reduce((sum, item) => sum + (item.amount || 0), 0);
    const known = dueItems.some((item) => item.amount !== null);
    const nearest = dueItems.length
      ? dueItems.reduce((min, item) => Math.min(min, item.days), Number.POSITIVE_INFINITY)
      : null;
    return { count: dueItems.length, total: known ? total : null, nearest };
  }, [dueItems]);

  const findingKpi = useMemo(() => {
    const open = findings.filter((item) => company === "all" || item.company === company);
    return {
      total: open.length,
      errors: open.filter((item) => item.severity === "error").length,
      warnings: open.filter((item) => item.severity === "warn").length,
    };
  }, [findings, company]);

  const scopeDocs = useMemo(
    () => (ctx?.docs || []).filter((doc) => company === "all" || doc.company === company),
    [ctx, company]
  );

  const devredenCard = useMemo(() => {
    if (!ctx) return null;
    return buildDevredenCard({
      docs: scopeDocs,
      fieldsByDoc: ctx.fieldsByDoc,
      linesByDoc: ctx.linesByDoc,
      year,
    });
  }, [ctx, scopeDocs, year]);

  const spark = useMemo(() => {
    if (!devredenCard) return [];
    return devredenCard.months
      .filter((row) => row.current !== null || row.currentPayable !== null)
      .slice(-6)
      .map((row) => row.current ?? 0);
  }, [devredenCard]);

  const matrices = useMemo(() => {
    if (!ctx) return null;
    const receipts = (ctx.receipts || []).filter(
      (item) => company === "all" || item.company === company
    );
    const build = (value) =>
      buildStateMatrix({
        docs: scopeDocs.filter((doc) => Number(doc.period_year) === value),
        fieldsByDoc: ctx.fieldsByDoc,
        linesByDoc: ctx.linesByDoc,
        receipts,
        calendar: ctx.calendar || [],
        sgkRates: ctx.sgkRates || [],
        taxSettings: ctx.taxSettings || {},
        tesvikRules: ctx.tesvikRules || [],
        year: value,
        basis: "period",
      });
    return { current: build(year), previous: build(year - 1) };
  }, [ctx, scopeDocs, year, company]);

  const monthSplit = useMemo(() => {
    if (!matrices) return null;
    const index = month - 1;
    const pick = (group) =>
      matrices.current.rows
        .filter((row) => row.group === group)
        .reduce((sum, row) => sum + (row.cells[index]?.value || 0), 0);
    const tax = pick("gib");
    const sgk = pick("sgk");
    return {
      tax,
      sgk,
      total: tax + sgk,
      has: matrices.current.rows.some((row) => row.cells[index]),
    };
  }, [matrices, month]);

  const chartData = useMemo(() => {
    if (!matrices) return [];
    const pick = (matrix, group, index) =>
      matrix.rows
        .filter((row) => row.group === group)
        .reduce((sum, row) => sum + (row.cells[index]?.value || 0), 0);
    return Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      year,
      name: MONTH_INITIALS[index],
      tax: pick(matrices.current, "gib", index),
      sgk: pick(matrices.current, "sgk", index),
      prev: matrices.previous.monthlyTotal[index] || null,
    }));
  }, [matrices, year]);

  const recentDocs = useMemo(
    () =>
      docs
        .filter((doc) => company === "all" || doc.company === company)
        .slice()
        .sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0))
        .slice(0, 5)
        .map((doc) => ({
          id: doc.id,
          docType: doc.doc_type,
          mime: doc.file_mime,
          companyName: companyMap.get(doc.company) || "",
          created: doc.created_date,
          state: docState(doc),
        })),
    [docs, company, companyMap]
  );

  const attention = useMemo(() => {
    const rank = { error: 0, warn: 1, info: 2 };
    return findings
      .filter((item) => company === "all" || item.company === company)
      .slice()
      .sort(
        (a, b) =>
          (rank[a.severity] ?? 3) - (rank[b.severity] ?? 3) ||
          new Date(b.created_date || 0) - new Date(a.created_date || 0)
      )
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        documentId: item.document,
        severity: item.severity,
        message: item.message_tr || item.title_tr || item.rule_code,
        ruleCode: item.rule_code,
        docType: item.doc_type,
        companyName: companyMap.get(item.company) || "",
      }));
  }, [findings, company, companyMap]);

  const lastUpdated = useMemo(() => {
    const stamps = (ctx?.docs || [])
      .map((doc) => doc.approved_at || doc.updated_date)
      .filter(Boolean)
      .map((value) => new Date(value).getTime())
      .filter((value) => !Number.isNaN(value));
    return stamps.length ? new Date(Math.max(...stamps)) : null;
  }, [ctx]);

  const upcoming = useMemo(
    () =>
      dueItems.slice(0, 6).map((item) => ({
        ...item,
        day: item.date.getDate(),
        monthShort: monthName(item.date.getMonth() + 1, lang).slice(0, 3),
      })),
    [dueItems, lang]
  );

  const exportExcel = () => {
    downloadCsv(
      `compliance-${year}-${String(month).padStart(2, "0")}`,
      [
        rt(lang, "rep.company"),
        ...columns.map((column) => shortType(column.doc_type)),
        rt(lang, "rep.board.approved"),
      ],
      rows.map((row) => [
        row.company.name,
        ...row.cells.map((cell) =>
          cell.state === "na" ? "—" : rt(lang, STATE_KEY[cell.state] || "rep.missing")
        ),
        `${row.approvedCount}/${row.cells.filter((cell) => cell.state !== "na").length}`,
      ])
    );
  };

  const exportPdf = async () => {
    setBusy(true);
    try {
      await downloadPdf(reportRef.current, `compliance-${year}-${String(month).padStart(2, "0")}`);
    } finally {
      setBusy(false);
    }
  };

  const dateLabel = `${now.getDate()} ${monthName(now.getMonth() + 1, lang)} ${now.getFullYear()}`;
  const updatedLabel = lastUpdated
    ? `${fmtDate(lastUpdated)} ${String(lastUpdated.getHours()).padStart(2, "0")}:${String(
        lastUpdated.getMinutes()
      ).padStart(2, "0")}`
    : null;

  return (
    <div className="min-h-full">
      <OverviewHeader
        lang={lang}
        dateLabel={dateLabel}
        companies={companies}
        company={company}
        onCompany={setCompany}
        year={year}
        month={month}
        onYear={setYear}
        onMonth={setMonth}
        onExcel={exportExcel}
        onPdf={exportPdf}
        busy={busy || loading}
      />

      <div ref={reportRef} className="mx-auto w-full max-w-[1440px] space-y-10 py-8">
        {loading ? (
          <OverviewSkeleton />
        ) : (
          <>
            <KpiGrid
              lang={lang}
              devreden={devredenCard}
              spark={spark}
              stateMonth={monthSplit}
              due={dueKpi}
              findings={findingKpi}
              loading={ctxLoading}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-6">
                <SectionCard title={rt(lang, "rep.ov.board")} bodyClassName="p-0">
                  {companies.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                      <p className="text-[13px] text-muted-foreground">{rt(lang, "rep.ov.noCompanies")}</p>
                      <Link
                        to="/companies"
                        className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        {rt(lang, "rep.ov.addCompany")}
                      </Link>
                    </div>
                  ) : columns.length === 0 ? (
                    <p className="px-6 py-16 text-center text-[13px] text-muted-foreground">
                      {rt(lang, "rep.board.none_due")}
                    </p>
                  ) : (
                    <BoardMatrix
                      lang={lang}
                      columns={columns}
                      rows={rows}
                      types={typeRows}
                    />
                  )}
                </SectionCard>

                <SectionCard title={rt(lang, "rep.ov.payments")}>
                  <PaymentsChart
                    lang={lang}
                    data={chartData}
                    year={year}
                    loading={ctxLoading}
                  />
                </SectionCard>
              </div>

              <div className="min-w-0 space-y-6">
                <UpcomingPayments lang={lang} items={upcoming} />
                <RecentUploads lang={lang} items={recentDocs} />
                <AttentionList lang={lang} items={attention} />
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground">
              {rt(lang, "rep.ov.footer")}
              {updatedLabel ? ` ${rt(lang, "rep.ov.updated")}: ${updatedLabel}` : ""}
            </p>
          </>
        )}
      </div>
    </div>
  );
}