// One loader for every report: approved declarations only, their read boxes,
// their employee rows, the deadline calendar and the editable rate/threshold
// records. Pages never query the database themselves.
import { base44 } from "@/api/base44Client";
import { fetchReportSettings } from "./reportSettings";
import { fieldMap } from "./reportFields";

const APPROVED = ["approved", "approved_with_note"];

const list = (promise) => promise.then((page) => page?.items || []).catch(() => []);

export async function loadReportContext({ years = [], companyId = "all" } = {}) {
  // A mizan is analysed by its own module; it is not a declaration.
  const docQuery = { status: { $in: APPROVED }, doc_type: { $ne: "MIZAN" } };
  if (years.length) docQuery.period_year = { $in: years };
  if (companyId !== "all") docQuery.company = companyId;

  const [companies, calendar, docs, receipts, reportSettings, taxSettings, sgkRates, tesvikRules] = await Promise.all([
    list(base44.entities.Company.filter(companyId === "all" ? {} : { id: companyId }, { sort: "name", limit: 200 })),
    list(base44.entities.TaxCalendar.filter({ active: true }, { limit: 100 })),
    list(base44.entities.TaxDocument.filter(docQuery, { limit: 2000 })),
    list(
      base44.entities.TaxDocument.filter(
        {
          doc_type: "MAKBUZ",
          status: { $in: APPROVED },
          ...(years.length ? { period_year: { $in: years } } : {}),
          ...(companyId !== "all" ? { company: companyId } : {}),
        },
        { limit: 1000 }
      )
    ),
    fetchReportSettings().catch(() => ({})),
    list(base44.entities.TaxSetting.filter({}, { limit: 200 })),
    list(base44.entities.SgkRate.filter({}, { sort: "-valid_from", limit: 100 })),
    list(base44.entities.TesvikRule.filter({}, { sort: "-valid_from", limit: 100 })),
  ]);

  const extractedIds = [...new Set(docs.map((doc) => doc.extracted_id).filter(Boolean))];
  const extracted = extractedIds.length
    ? await list(base44.entities.ExtractedData.filter({ id: { $in: extractedIds } }, { limit: 2000 }))
    : [];
  const extractedByDoc = new Map();
  extracted.forEach((record) => {
    extractedByDoc.set(record.document, record);
    if (record.id) extractedByDoc.set(record.id, record);
  });

  const docIds = docs.map((doc) => doc.id);
  const lines = docIds.length
    ? await list(base44.entities.DocumentLine.filter({ document: { $in: docIds } }, { limit: 4000 }))
    : [];

  const fieldsByDoc = new Map();
  docs.forEach((doc) => {
    fieldsByDoc.set(doc.id, fieldMap(extractedByDoc.get(doc.extracted_id) || null));
  });

  const linesByDoc = new Map();
  lines.forEach((line) => {
    if (!linesByDoc.has(line.document)) linesByDoc.set(line.document, []);
    linesByDoc.get(line.document).push(line);
  });

  const taxMap = {};
  taxSettings.forEach((row) => {
    if (row.key) taxMap[row.key] = row;
  });

  return {
    companies,
    calendar,
    docs,
    receipts,
    reportSettings,
    taxSettings: taxMap,
    sgkRates,
    tesvikRules,
    fieldsByDoc,
    linesByDoc,
  };
}

export const companyName = (companies = [], id) => companies.find((c) => c.id === id)?.name || "";

export const docsOf = (docs = [], { companyId, docType, year, month, quarter } = {}) =>
  docs.filter(
    (doc) =>
      (companyId === undefined || companyId === "all" || doc.company === companyId) &&
      (!docType || doc.doc_type === docType) &&
      (year === undefined || Number(doc.period_year) === Number(year)) &&
      (month === undefined || Number(doc.period_month) === Number(month)) &&
      (quarter === undefined || Number(doc.period_quarter) === Number(quarter))
  );

// The single approved document of a company + type + period (latest version).
export function docOf(docs = [], { companyId, docType, year, month, quarter }) {
  return (
    docsOf(docs, { companyId, docType, year, month, quarter }).sort(
      (a, b) => Number(b.version || 1) - Number(a.version || 1)
    )[0] || null
  );
}

// The rate record in force on a date (period month end).
export function rateOn(records = [], date) {
  if (!date) return records[0] || null;
  const stamp = new Date(date).getTime();
  return (
    records.find((record) => {
      const from = record.valid_from ? new Date(record.valid_from).getTime() : -Infinity;
      const to = record.valid_to ? new Date(record.valid_to).getTime() : Infinity;
      return stamp >= from && stamp <= to;
    }) || null
  );
}

export function periodDate(year, month) {
  const m = Number(month) || 12;
  return new Date(Number(year), m - 1, 28);
}

export function sgkRateFor(sgkRates = [], taxSettings = {}, year, month) {
  const record = rateOn(sgkRates, periodDate(year, month));
  const setting = (key, fallback) => {
    const row = taxSettings[key];
    return row && row.value != null ? Number(row.value) : fallback;
  };
  const total = setting("sgk_employee_share", 15);
  const employer = setting("sgk_employer_share", 22.5);
  return {
    employee: record?.employee_pct != null ? Number(record.employee_pct) : Math.max(total - 1, 0),
    employeeUnemployment: record?.employee_unemployment_pct != null ? Number(record.employee_unemployment_pct) : 1,
    employer: record?.employer_pct != null ? Number(record.employer_pct) : Math.max(employer - 2, 0),
    employerUnemployment: record?.employer_unemployment_pct != null ? Number(record.employer_unemployment_pct) : 2,
  };
}