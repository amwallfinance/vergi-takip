// Data of the carried-forward VAT KPI card: the latest period on file, its
// month-over-month change, the same month of last year, the P01 chain gap and
// the two yearly series the card draws.
import { devredenSeries } from "./devredenKpi";
import { num } from "./reportFields";

const TOLERANCE = 0.05;
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
const key = (year, month) => Number(year) * 100 + Number(month);

const carriedOf = (point) =>
  point && point.carriedOut !== null ? num(point.carriedOut) : null;

const payableOf = (point) =>
  point && carriedOf(point) === 0 && num(point.payable) > 0 ? num(point.payable) : null;

export function buildDevredenCard({ docs = [], fieldsByDoc, linesByDoc, companyId, year }) {
  const series = devredenSeries({ docs, fieldsByDoc, linesByDoc, companyId });
  if (!series.length) return null;

  const latest = series[0];
  const byPeriod = new Map(series.map((point) => [key(point.year, point.month), point]));
  const pointOf = (y, m) => byPeriod.get(key(y, m)) || null;

  const chartYear = Number(year) || latest.year;
  const months = MONTHS.map((month) => {
    const current = pointOf(chartYear, month);
    const previous = pointOf(chartYear - 1, month);
    return {
      month,
      current: carriedOf(current),
      currentPayable: payableOf(current),
      previous: carriedOf(previous),
      previousPayable: payableOf(previous),
      docId: current?.docId || null,
    };
  });

  const devreden = num(latest.carriedOut);
  const payable = num(latest.payable);
  const mode = devreden > 0 ? "carried" : payable > 0 ? "payable" : "none";

  const previousPeriod =
    latest.month === 1 ? pointOf(latest.year - 1, 12) : pointOf(latest.year, latest.month - 1);
  const prevValue = carriedOf(previousPeriod);
  const change = prevValue === null ? null : devreden - prevValue;
  const changePct = prevValue ? (change / prevValue) * 100 : null;

  const sameMonthLastYear = pointOf(latest.year - 1, latest.month);
  const prevYearValue = carriedOf(sameMonthLastYear);

  // P01: the previous period's carried-out must be this period's carried-in.
  let p01 = null;
  if (previousPeriod && latest.carriedIn !== null && previousPeriod.carriedOut !== null) {
    const diff = num(latest.carriedIn) - num(previousPeriod.carriedOut);
    if (Math.abs(diff) > TOLERANCE) p01 = { diff };
  }

  return {
    latest,
    mode,
    devreden,
    payable,
    prevValue,
    change,
    changePct,
    prevYearValue,
    p01,
    chartYear,
    months,
  };
}