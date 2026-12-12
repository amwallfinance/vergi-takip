// Deterministic deadline engine for the reports: every due date comes from
// TaxCalendar, never from a guess inside a page.

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export function dayInMonth(year, month, day) {
  const last = new Date(year, month, 0).getDate();
  return new Date(year, month - 1, Math.min(Math.max(1, num(day) || 1), last));
}

export const isQuarterMonth = (month) => num(month) % 3 === 0;

// Deadline for a declaration period (annual ones fall due the following year).
export function periodDeadline(rule, periodYear, periodMonth) {
  if (!rule) return null;
  if (rule.periodicity === "annual") {
    return dayInMonth(num(periodYear) + 1, num(rule.due_month) || 4, rule.due_day);
  }
  const offset = num(rule.offset_months);
  const base = new Date(num(periodYear), num(periodMonth) - 1 + offset, 1);
  return dayInMonth(base.getFullYear(), base.getMonth() + 1, rule.due_day);
}

// Columns of the board due in the selected month.
export function dueColumns(calendar = [], month) {
  return calendar.filter((rule) => {
    if (rule.active === false) return false;
    if (rule.periodicity === "quarterly") return isQuarterMonth(month);
    if (rule.periodicity === "annual") return num(rule.due_month) === num(month);
    return true;
  });
}

// Period a board column covers in the selected year/month.
export function columnPeriod(rule, year, month) {
  if (rule.periodicity === "annual") {
    return { period_year: num(year) - 1, period_month: null };
  }
  return { period_year: num(year), period_month: num(month) };
}

export function findDeclaration(docs = [], { company, docType, periodYear, periodMonth }) {
  return (
    docs.find(
      (doc) =>
        doc.company === company &&
        doc.doc_type === docType &&
        num(doc.period_year) === num(periodYear) &&
        (periodMonth == null || num(doc.period_month) === num(periodMonth)) &&
        doc.status !== "rejected" &&
        doc.status !== "superseded"
    ) || null
  );
}

export const isApproved = (doc) =>
  doc?.status === "approved" || doc?.status === "approved_with_note";

export function cellState(doc, deadline, today = new Date()) {
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const late = deadline instanceof Date && deadline < startOfToday;
  if (!doc) return late ? "late" : "missing";
  if (isApproved(doc)) return "approved";
  if (late) return "late";
  return doc.status === "draft" ? "draft" : "needs_type";
}

export function fmtDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;
}

export const daysBetween = (from, to) =>
  Math.round((new Date(to) - new Date(from)) / 86400000);

// Deadlines falling in the next `days` days, with the period they belong to.
export function upcomingDue(calendar = [], from = new Date(), days = 10) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + days);
  const out = [];

  calendar
    .filter((rule) => rule.active !== false)
    .forEach((rule) => {
      if (rule.periodicity === "annual") {
        [start.getFullYear(), start.getFullYear() + 1].forEach((y) => {
          const date = dayInMonth(y, num(rule.due_month) || 4, rule.due_day);
          if (date >= start && date <= end) {
            out.push({ rule, date, periodYear: y - 1, periodMonth: null });
          }
        });
        return;
      }
      for (let k = 0; k <= 2; k += 1) {
        const base = new Date(start.getFullYear(), start.getMonth() + k, 1);
        const deadlineMonth = base.getMonth() + 1;
        const periodMonth = ((deadlineMonth - num(rule.offset_months) - 1 + 12) % 12) + 1;
        if (rule.periodicity === "quarterly" && !isQuarterMonth(periodMonth)) continue;
        const date = dayInMonth(base.getFullYear(), deadlineMonth, rule.due_day);
        if (date < start || date > end) continue;
        out.push({ rule, date, periodYear: base.getFullYear(), periodMonth });
      }
    });

  return out.sort((a, b) => a.date - b.date);
}