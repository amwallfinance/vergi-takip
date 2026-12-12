// Report "Efektif vergi yükü": everything payable to the state (GİB + SGK) of the
// month, as a share of the declared sales of the same month.
import { buildStateMatrix } from "./statePayable";
import { kdv1Values, num } from "./reportFields";

export function salesByMonth(docs = [], fieldsByDoc, year) {
  return Array.from({ length: 12 }, (_, index) => {
    const doc = docs.find(
      (item) => item.doc_type === "KDV1" && Number(item.period_year) === Number(year) && Number(item.period_month) === index + 1
    );
    return {
      month: index + 1,
      docId: doc?.id || null,
      sales: doc ? kdv1Values(doc, fieldsByDoc?.get(doc.id)).matrah : null,
    };
  });
}

export function buildEffectiveTax({ companyId, companies, docs, fieldsByDoc, linesByDoc, receipts, calendar, sgkRates, taxSettings, tesvikRules = [], year }) {
  const companyDocs = docs.filter((doc) => doc.company === companyId && Number(doc.period_year) === Number(year));
  const matrix = buildStateMatrix({
    docs: companyDocs,
    fieldsByDoc,
    linesByDoc,
    receipts: receipts.filter((receipt) => receipt.company === companyId),
    calendar,
    sgkRates,
    taxSettings,
    tesvikRules,
    year,
  });
  const sales = salesByMonth(companyDocs, fieldsByDoc, year);

  const monthly = sales.map((row, index) => {
    const state = matrix.monthlyTotal[index];
    const paid = matrix.monthlyPaid[index];
    return {
      month: row.month,
      docId: row.docId,
      sales: row.sales,
      realCost: state,
      paidToGov: paid,
      realCostPct: row.sales ? (state / row.sales) * 100 : null,
      paidPct: row.sales ? (paid / row.sales) * 100 : null,
    };
  });

  const totalSales = sales.some((row) => row.sales !== null)
    ? sales.reduce((sum, row) => sum + num(row.sales), 0)
    : null;

  return {
    monthly,
    totalSales,
    realCost: matrix.totals.total,
    paidToGov: matrix.totals.paid,
    realCostPct: totalSales ? (matrix.totals.total / totalSales) * 100 : null,
    paidPct: totalSales ? (matrix.totals.paid / totalSales) * 100 : null,
    companyName: companies.find((company) => company.id === companyId)?.name || "",
  };
}