// KPI of the carried-forward VAT report: the latest period on file (whatever its
// year), its change, how long the balance lasts and the chain check of the
// declaration against the previous period (rule P01/P002).
import { kdv1Values, num } from "./reportFields";
import { gibRows } from "./gib";

const TOLERANCE = 0.05;
const key = (year, month) => Number(year) * 100 + Number(month);

// A slip proves the carried-forward balance of its KDV line.
function slipPoint(doc, lines) {
  const line = gibRows(lines).find((row) => row.kod === "0015" || row.tur === "KDV");
  if (!line) return null;
  return {
    year: Number(doc.period_year),
    month: Number(doc.period_month),
    docId: doc.id,
    source: "slip",
    carriedIn: null,
    calculated: line.tahakkukEden,
    deductions: line.mahsupEdilen,
    carriedOut: Math.max(num(line.mahsupEdilen) - num(line.tahakkukEden), 0),
    payable: line.odenecek,
    isCorrection: false,
    approvedAt: doc.approved_at || doc.updated_date,
  };
}

// Every period of the company that has a KDV 1 on file, newest first.
export function devredenSeries({ docs = [], fieldsByDoc, linesByDoc, companyId }) {
  const list = docs.filter((doc) => !companyId || doc.company === companyId);
  const docById = new Map(list.map((doc) => [doc.id, doc]));
  const points = new Map();

  list
    .filter((doc) => doc.doc_type === "KDV1" && Number(doc.period_month))
    .forEach((doc) => {
      const values = kdv1Values(doc, fieldsByDoc?.get(doc.id));
      points.set(key(doc.period_year, doc.period_month), {
        year: Number(doc.period_year),
        month: Number(doc.period_month),
        docId: doc.id,
        source: "decl",
        carriedIn: values.carriedIn,
        calculated: values.calculated,
        deductions: values.deductions,
        carriedOut: values.carriedOut,
        payable: values.payableVat ?? values.payable,
        isCorrection: Boolean(doc.is_correction || doc.supersedes),
        approvedAt: doc.approved_at,
      });
    });

  // A slip is only used for a period that has no approved KDV 1 declaration.
  list
    .filter((doc) => doc.doc_type === "GIB_TAHAKKUK" && Number(doc.period_month))
    .forEach((doc) => {
      const linked = docById.get(doc.linked_document);
      if (linked?.doc_type === "KDV2") return;
      const period = key(doc.period_year, doc.period_month);
      if (points.has(period)) return;
      const point = slipPoint(doc, linesByDoc?.get(doc.id) || []);
      if (point) points.set(period, point);
    });

  return [...points.values()].sort((a, b) => key(b.year, b.month) - key(a.year, a.month));
}

export function latestDevreden({ docs, fieldsByDoc, linesByDoc, companyId }) {
  const series = devredenSeries({ docs, fieldsByDoc, linesByDoc, companyId });
  if (!series.length) return null;

  const latest = series[0];
  const previous = series[1] || null;
  const devreden = num(latest.carriedOut);
  const payable = num(latest.payable);
  const mode = devreden > 0 ? "carried" : payable > 0 ? "payable" : "none";

  const previousDevreden = previous ? num(previous.carriedOut) : null;
  const change = previousDevreden === null ? null : devreden - previousDevreden;
  const changePct = previousDevreden ? (change / previousDevreden) * 100 : null;

  // Same formula as the report: the balance divided by the average net VAT of
  // the last six periods that carry a balance.
  const withBalance = series.filter((row) => row.carriedOut !== null).slice(0, 6);
  const nets = withBalance
    .map((row) => (row.calculated === null || row.deductions === null ? null : num(row.calculated) - num(row.deductions)))
    .filter((value) => value !== null);
  const netAverage = nets.length ? nets.reduce((sum, value) => sum + value, 0) / nets.length : null;
  const monthsToConsume = netAverage !== null && netAverage > 0 ? devreden / netAverage : null;

  // P01: the previous period's carried-out must be this period's carried-in.
  const expected =
    latest.month === 1 ? { year: latest.year - 1, month: 12 } : { year: latest.year, month: latest.month - 1 };
  const adjacent = previous && previous.year === expected.year && previous.month === expected.month;
  let continuity = { ok: null, diff: null };
  if (adjacent && latest.carriedIn !== null && previous.carriedOut !== null) {
    const diff = num(latest.carriedIn) - num(previous.carriedOut);
    continuity = { ok: Math.abs(diff) <= TOLERANCE, diff };
  }

  return { latest, previous, mode, devreden, payable, change, changePct, netAverage, monthsToConsume, continuity };
}