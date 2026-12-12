// Report "Vergi nakit tahmini (30/60/90)": for every deadline of the calendar
// in the next 90 days, the exact payable of an approved declaration or the
// average of the same obligation over its last three periods, labelled as an
// estimate.
import { dayInMonth } from "./reportPeriods";
import { docAmount, fval, num } from "./reportFields";
import { kdv1Values, muhsgkValues, geciciValues, kurumlarValues } from "./reportFields";

const days = (from, to) => Math.round((to - from) / 86400000);

const amountOf = (doc, map) => {
  if (!doc) return null;
  if (doc.doc_type === "KDV1") return kdv1Values(doc, map).payable ?? docAmount(doc);
  if (doc.doc_type === "MUHSGK") {
    const values = muhsgkValues(doc, map);
    return values.terkinAfter ?? values.payable;
  }
  if (doc.doc_type === "KURUM_GECICI" || doc.doc_type === "GELIR_GECICI") return geciciValues(doc, map).payable;
  if (doc.doc_type === "KURUMLAR" || doc.doc_type === "GELIR") return kurumlarValues(doc, map).payable;
  return docAmount(doc);
};

const periodKey = (doc) => Number(doc.period_year) * 100 + (Number(doc.period_month) || 0);

export function buildForecast({ companies = [], docs = [], fieldsByDoc, calendar = [], today = new Date() }) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const horizon = new Date(start);
  horizon.setDate(horizon.getDate() + 90);

  const rows = [];

  companies.forEach((company) => {
    calendar
      .filter((rule) => rule.active !== false)
      .forEach((rule) => {
        for (let k = 0; k <= 3; k += 1) {
          const base = new Date(start.getFullYear(), start.getMonth() + k, 1);
          if (rule.periodicity === "annual" && Number(rule.due_month) !== base.getMonth() + 1) continue;
          const date = dayInMonth(base.getFullYear(), base.getMonth() + 1, rule.due_day);
          if (date < start || date > horizon) continue;

          const offset = num(rule.offset_months);
          let periodMonth = base.getMonth() + 1 - offset;
          let periodYear = base.getFullYear();
          while (periodMonth < 1) {
            periodMonth += 12;
            periodYear -= 1;
          }
          if (rule.periodicity === "quarterly" && periodMonth % 3 !== 0) continue;
          if (rule.periodicity === "annual") {
            periodYear = base.getFullYear() - 1;
            periodMonth = null;
          }

          const periodDocs = docs
            .filter(
              (doc) =>
                doc.company === company.id &&
                doc.doc_type === rule.doc_type &&
                (periodMonth === null
                  ? Number(doc.period_year) === Number(periodYear)
                  : Number(doc.period_year) === Number(periodYear) && Number(doc.period_month) === Number(periodMonth))
            )
            .sort((a, b) => periodKey(b) - periodKey(a));

          const current = periodDocs[0] || null;
          const exact = current ? amountOf(current, fieldsByDoc?.get(current.id)) : null;

          let estimate = null;
          if (exact === null) {
            const history = docs
              .filter((doc) => doc.company === company.id && doc.doc_type === rule.doc_type && periodKey(doc) < periodKey({ period_year: periodYear, period_month: periodMonth || 0 }))
              .sort((a, b) => periodKey(b) - periodKey(a))
              .slice(0, 3)
              .map((doc) => amountOf(doc, fieldsByDoc?.get(doc.id)))
              .filter((value) => value !== null);
            estimate = history.length ? history.reduce((sum, v) => sum + v, 0) / history.length : null;
          }

          rows.push({
            key: `${company.id}-${rule.doc_type}-${date.toISOString()}`,
            companyId: company.id,
            companyName: company.name,
            docType: rule.doc_type,
            periodYear,
            periodMonth,
            dueDate: date,
            daysLeft: days(start, date),
            amount: exact !== null ? exact : estimate,
            estimated: exact === null,
            docId: current?.id || null,
          });
        }
      });
  });

  const buckets = [30, 60, 90].map((limit) => {
    const inBucket = rows.filter((row) => row.daysLeft <= limit);
    return {
      limit,
      count: inBucket.length,
      total: inBucket.reduce((sum, row) => sum + num(row.amount), 0),
      estimated: inBucket.filter((row) => row.estimated).length,
    };
  });

  return { rows: rows.sort((a, b) => a.dueDate - b.dueDate), buckets };
}

export { fval };