// Analysis reports: carried-forward VAT, purchase / sales ratio and the
// year-over-year comparison. Everything comes from approved declarations.
import { kdv1Values, muhsgkValues, fval, num } from "./reportFields";

const avg = (values) => {
  const list = values.filter((v) => v !== null && v !== undefined);
  return list.length ? list.reduce((sum, v) => sum + v, 0) / list.length : null;
};

export function buildDevreden({ docs = [], fieldsByDoc, year, growthMonths = 3 }) {
  const months = Array.from({ length: 12 }, (_, index) => {
    const doc = docs.find(
      (item) => item.doc_type === "KDV1" && Number(item.period_year) === Number(year) && Number(item.period_month) === index + 1
    );
    if (!doc) return { month: index + 1, docId: null, carriedIn: null, calculated: null, deductions: null, carriedOut: null, change: null, flag: false };
    const values = kdv1Values(doc, fieldsByDoc?.get(doc.id));
    return {
      month: index + 1,
      docId: doc.id,
      carriedIn: values.carriedIn,
      calculated: values.calculated,
      deductions: values.deductions,
      carriedOut: values.carriedOut,
      change: null,
      flag: false,
    };
  });

  let streak = 0;
  months.forEach((row, index) => {
    const previous = index > 0 ? months[index - 1].carriedOut : null;
    row.change = row.carriedOut !== null && previous !== null ? row.carriedOut - previous : null;
    if (row.change !== null && row.change > 0) {
      streak += 1;
      row.flag = streak >= num(growthMonths) && num(growthMonths) > 0;
    } else {
      streak = 0;
    }
  });

  const withBalance = months.filter((row) => row.carriedOut !== null);
  const last = withBalance[withBalance.length - 1] || null;
  const recent = withBalance.slice(-6);
  const netAverage = avg(recent.map((row) => (row.calculated === null || row.deductions === null ? null : row.calculated - row.deductions)));
  const monthsToConsume = last && netAverage !== null && netAverage > 0 ? last.carriedOut / netAverage : null;

  return { months, monthsToConsume, netAverage };
}

export function buildPurchaseRatio({ docs = [], fieldsByDoc, year, redThreshold = 2 }) {
  const months = Array.from({ length: 12 }, (_, index) => {
    const doc = docs.find(
      (item) => item.doc_type === "KDV1" && Number(item.period_year) === Number(year) && Number(item.period_month) === index + 1
    );
    if (!doc) return { month: index + 1, docId: null, purchases: null, sales: null, ratio: null, tone: "" };
    const values = kdv1Values(doc, fieldsByDoc?.get(doc.id));
    const ratio = values.purchaseBaseTotal !== null && values.matrah ? values.purchaseBaseTotal / values.matrah : null;
    return {
      month: index + 1,
      docId: doc.id,
      purchases: values.purchaseBaseTotal,
      sales: values.matrah,
      ratio,
      tone: ratio === null ? "" : ratio > redThreshold ? "red" : ratio >= 1 ? "amber" : "green",
    };
  });
  const valid = months.filter((row) => row.ratio !== null);
  const average = valid.length ? valid.reduce((sum, row) => sum + row.ratio, 0) / valid.length : null;
  return { months, average };
}

export function buildYoY({ docs = [], fieldsByDoc, receipts = [], year, month }) {
  const metricSet = (targetYear, onlyMonth) => {
    const list = docs.filter(
      (doc) =>
        Number(doc.period_year) === Number(targetYear) &&
        (onlyMonth === undefined || onlyMonth === null || Number(doc.period_month) === Number(onlyMonth))
    );
    const kdv1 = list.filter((doc) => doc.doc_type === "KDV1");
    const muhsgk = list.filter((doc) => doc.doc_type === "MUHSGK");
    const kdvValues = kdv1.map((doc) => kdv1Values(doc, fieldsByDoc?.get(doc.id)));
    const muhValues = muhsgk.map((doc) => muhsgkValues(doc, fieldsByDoc?.get(doc.id)));
    const yearReceipts = receipts.filter(
      (receipt) =>
        Number(receipt.period_year) === Number(targetYear) &&
        (onlyMonth === undefined || onlyMonth === null || Number(receipt.period_month) === Number(onlyMonth))
    );
    return {
      sales: kdvValues.some((v) => v.matrah !== null) ? kdvValues.reduce((sum, v) => sum + num(v.matrah), 0) : null,
      calculatedVat: kdvValues.some((v) => v.calculated !== null) ? kdvValues.reduce((sum, v) => sum + num(v.calculated), 0) : null,
      vatPayable: kdvValues.some((v) => v.payable !== null) ? kdvValues.reduce((sum, v) => sum + num(v.payable), 0) : null,
      withholding: muhValues.some((v) => v.totalWithholding !== null)
        ? muhValues.reduce((sum, v) => sum + num(v.totalWithholding), 0)
        : null,
      headcount: null,
      totalPek: null,
      govPayments: yearReceipts.length ? yearReceipts.reduce((sum, receipt) => sum + num(receipt.total_amount), 0) : null,
    };
  };

  const METRICS = ["sales", "calculatedVat", "vatPayable", "withholding", "headcount", "totalPek", "govPayments"];
  const compare = (current, previous) =>
    METRICS.map((key) => {
      const now = current[key];
      const before = previous[key];
      return {
        key,
        current: now,
        previous: before,
        diff: now !== null && before !== null ? now - before : null,
        pct: now !== null && before !== null && before !== 0 ? ((now - before) / before) * 100 : null,
      };
    });

  return {
    month: compare(metricSet(year, month), metricSet(year - 1, month)),
    ytd: compare(metricSet(year), metricSet(year - 1)),
  };
}

export function payrollHeadcount({ docs = [], linesByDoc, year, month }) {
  const target = docs.find(
    (doc) =>
      doc.doc_type === "MUHSGK" &&
      Number(doc.period_year) === Number(year) &&
      (month === undefined || Number(doc.period_month) === Number(month))
  );
  if (!target) return null;
  const lines = (linesByDoc?.get(target.id) || []).filter((line) => line.line_type === "employee");
  return lines.length || null;
}

export { fval };