// Tax obligation ledger: builds the period obligations a company owes,
// estimates their amounts from the app data and computes late penalties.

import moment from "moment";
import { computePayroll } from "@/lib/payroll";

export const LATENESS_MONTHLY_RATE = 2.5;
export const OBLIGATION_TYPES = ["kdv", "muhtasar", "sgk", "gecici_vergi"];
const MONTHS_BACK = 12;

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export function obligationKey(o) {
  return `${o.obligation_type}:${o.period_year}-${o.period_month}`;
}

function dayIn(year, monthIndex, day) {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(Math.max(1, num(day) || 1), last));
}

const iso = (d) => moment(d).format("YYYY-MM-DD");

// All obligations that legally exist for the given months, with their deadlines.
export function buildExpectedObligations({ company, settings, today = new Date(), monthsBack = MONTHS_BACK }) {
  const s = settings || {};
  const list = [];
  const start = moment(today).startOf("month");

  for (let i = 0; i <= monthsBack; i += 1) {
    const period = moment(start).subtract(i, "month");
    const y = period.year();
    const m = period.month() + 1;
    const mi = m - 1;
    const push = (type, due) =>
      list.push({ obligation_type: type, period_month: m, period_year: y, due_date: iso(due) });

    push("kdv", dayIn(y, mi + 1, s.deadline_kdv || 28));

    const quarterly = company?.muhtasar_period === "quarterly";
    if (!quarterly || m % 3 === 0) {
      push("muhtasar", dayIn(y, mi + 1, s.deadline_muhtasar || 26));
    }

    push("sgk", new Date(y, mi + 2, 0));

    if (m % 3 === 0) push("gecici_vergi", dayIn(y, mi + 2, 17));
  }

  return list;
}

// Rough amount owed for a period, based on the documents, rents and payroll on file.
export function estimateAmounts({ company, settings, documents = [], rents = [], employees = [], period }) {
  const s = settings || {};
  const docs = documents.filter(
    (d) =>
      d.company === company?.id &&
      num(d.period_month) === Number(period.period_month) &&
      num(d.period_year) === Number(period.period_year)
  );

  const salesKdv = docs.filter((d) => d.doc_type === "sales_invoice").reduce((a, d) => a + num(d.kdv_amount), 0);
  const purchaseKdv = docs.filter((d) => d.doc_type === "purchase_invoice").reduce((a, d) => a + num(d.kdv_amount), 0);
  const kdv = Math.max(salesKdv - purchaseKdv, 0);

  const stopajRate = s.rent_stopaj_rate === undefined ? 20 : num(s.rent_stopaj_rate);
  const rentStopaj = rents
    .filter((r) => r.landlord_type === "individual")
    .reduce((a, r) => a + (num(r.monthly_rent_amount) * stopajRate) / 100, 0);

  let incomeTax = 0;
  let sgk = 0;
  for (const employee of employees) {
    const calc = computePayroll(employee, s);
    incomeTax += calc.incomeTax;
    sgk += calc.sgkEmployee + calc.sgkEmployer;
  }

  const round = (n) => Math.round(n * 100) / 100;
  return {
    kdv: round(kdv),
    muhtasar: round(rentStopaj + incomeTax),
    sgk: round(sgk),
    gecici_vergi: 0,
  };
}

export function monthsLate(dueDate, today = new Date()) {
  if (!dueDate) return 0;
  const due = moment(dueDate).startOf("day");
  const now = moment(today).startOf("day");
  if (!now.isAfter(due)) return 0;
  return Math.max(1, Math.ceil(now.diff(due, "days") / 30));
}

export function estimatePenalty(amount, dueDate, today = new Date()) {
  const late = monthsLate(dueDate, today);
  if (!late) return 0;
  return Math.round(num(amount) * (LATENESS_MONTHLY_RATE / 100) * late * 100) / 100;
}

export function penaltyOf(o, today = new Date()) {
  const recorded = num(o.penalty_amount);
  return recorded > 0 ? recorded : estimatePenalty(o.amount_due, o.due_date, today);
}

export function displayStatus(o, today = new Date()) {
  if (o.status === "paid") return "paid";
  if (o.status === "partial") return "partial";
  if (o.due_date && moment(o.due_date).isBefore(moment(today).startOf("day"))) return "overdue";
  return "pending";
}

export function obligationTotals(items, today = new Date()) {
  const base = { due: 0, penalties: 0, paid: 0, remaining: 0, overdue_count: 0, paid_count: 0 };
  return items.reduce((acc, o) => {
    const due = num(o.amount_due);
    const penalty = penaltyOf(o, today);
    const paid = num(o.paid_amount);
    const status = displayStatus(o, today);
    return {
      due: acc.due + due,
      penalties: acc.penalties + penalty,
      paid: acc.paid + paid,
      remaining: acc.remaining + Math.max(due + penalty - paid, 0),
      overdue_count: acc.overdue_count + (status === "overdue" ? 1 : 0),
      paid_count: acc.paid_count + (status === "paid" ? 1 : 0),
    };
  }, base);
}