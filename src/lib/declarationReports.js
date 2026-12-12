// Report "Aylık beyanname raporu": one matrix per declaration type, columns =
// months (quarters for geçici vergi, years for kurumlar / gelir).
import { kdv1Values, kdv2Values, muhsgkValues, geciciValues, kurumlarValues, posValues, num } from "./reportFields";
import { employeeRows, computeEmployeeMonth } from "./payrollReport";
import { sgkRateFor } from "./reportContext";

const months = Array.from({ length: 12 }, (_, index) => ({ key: index + 1, label: index + 1 }));

const emptyCell = () => ({ value: null, docId: null });

const findDoc = (docs, docType, year, month) =>
  docs.find(
    (doc) => doc.doc_type === docType && Number(doc.period_year) === Number(year) && Number(doc.period_month) === Number(month)
  ) || null;

export function buildKdv1({ docs, fieldsByDoc, year }) {
  const values = months.map((column) => {
    const doc = findDoc(docs, "KDV1", year, column.key);
    return { doc, value: doc ? kdv1Values(doc, fieldsByDoc?.get(doc.id)) : null };
  });
  const cell = (index, pick) => ({
    value: values[index].value ? pick(values[index].value) : null,
    docId: values[index].doc?.id || null,
  });
  // POS kart satışı: the card collections the banks reported for the month, the
  // card sales declared on the KDV 1 and their difference (rule K07b).
  const posOf = (month) =>
    docs.filter(
      (doc) =>
        doc.doc_type === "POS_REPORT" &&
        Number(doc.period_year) === Number(year) &&
        Number(doc.period_month) === Number(month)
    );
  const posTotal = (month) => {
    const list = posOf(month);
    if (!list.length) return null;
    return list.reduce((sum, doc) => sum + num(posValues(doc, fieldsByDoc?.get(doc.id)).total), 0);
  };

  const rows = [
    { key: "matrah", cells: months.map((_, i) => cell(i, (v) => v.matrah)) },
    { key: "calculated", cells: months.map((_, i) => cell(i, (v) => v.calculated)) },
    { key: "purchaseBase1", cells: months.map((_, i) => cell(i, (v) => v.purchaseBase.r1)) },
    { key: "vat1", cells: months.map((_, i) => cell(i, (v) => v.purchases.r1)) },
    { key: "purchaseBase10", cells: months.map((_, i) => cell(i, (v) => v.purchaseBase.r10)) },
    { key: "vat10", cells: months.map((_, i) => cell(i, (v) => v.purchases.r10)) },
    { key: "purchaseBase20", cells: months.map((_, i) => cell(i, (v) => v.purchaseBase.r20)) },
    { key: "vat20", cells: months.map((_, i) => cell(i, (v) => v.purchases.r20)) },
    { key: "carriedIn", cells: months.map((_, i) => cell(i, (v) => v.carriedIn)) },
    { key: "payable", cells: months.map((_, i) => cell(i, (v) => v.payable)) },
    { key: "carriedOut", cells: months.map((_, i) => cell(i, (v) => v.carriedOut)) },
    {
      key: "posCardSales",
      cells: months.map((column) => ({
        value: posTotal(column.key),
        docId: posOf(column.key)[0]?.id || null,
      })),
    },
    { key: "cardSalesDeclared", cells: months.map((_, i) => cell(i, (v) => v.cardSales)) },
    {
      key: "cardSalesDiff",
      cells: months.map((column, i) => {
        const pos = posTotal(column.key);
        if (pos === null) return { value: null, docId: null };
        return { value: pos - (values[i].value?.cardSales ?? 0), docId: values[i].doc?.id || null };
      }),
    },
  ];

  let running = 0;
  const cumulative = months.map((_, index) => {
    const doc = values[index].doc;
    const value = values[index].value?.matrah;
    if (value !== null && value !== undefined) running += value;
    return { value: value === null || value === undefined ? null : running, docId: doc?.id || null };
  });
  rows.push({ key: "cumulativeSales", cells: cumulative, noTotal: true });

  return { columns: months, rows, carriedOut: months.map((column, i) => ({ month: column.key, value: values[i].value?.carriedOut ?? null })) };
}

export function buildMuhsgk({ docs, fieldsByDoc, linesByDoc, sgkRates, taxSettings, year }) {
  const slots = months.map((column) => {
    const doc = findDoc(docs, "MUHSGK", year, column.key);
    if (!doc) return { doc: null, values: null, payroll: null };
    const sgk = sgkRateFor(sgkRates, taxSettings, year, column.key);
    const employees = employeeRows(linesByDoc?.get(doc.id) || []).map((employee) =>
      computeEmployeeMonth(employee, { sgk, tesvikRules: [], year, month: column.key })
    );
    const payroll = employees.length
      ? {
          count: employees.length,
          days: employees.reduce((sum, row) => sum + num(row.days), 0),
          pek: employees.reduce((sum, row) => sum + num(row.pek), 0),
          employeeShare: employees.reduce((sum, row) => sum + num(row.employeeShare), 0),
          employerShare: employees.reduce((sum, row) => sum + num(row.employerShare), 0),
          incentive: employees.reduce((sum, row) => sum + num(row.incentive), 0),
        }
      : null;
    return { doc, values: muhsgkValues(doc, fieldsByDoc?.get(doc.id)), payroll };
  });

  const row = (key, pick) => ({ key, cells: slots.map((slot) => ({ value: slot.values ? pick(slot) : null, docId: slot.doc?.id || null })) });
  const rows = [
    { key: "employeeCount", cells: slots.map((slot) => ({ value: slot.payroll?.count ?? null, docId: slot.doc?.id || null })), decimals: 0 },
    { key: "totalDays", cells: slots.map((slot) => ({ value: slot.payroll?.days ?? null, docId: slot.doc?.id || null })), decimals: 0 },
    { key: "totalPek", cells: slots.map((slot) => ({ value: slot.payroll?.pek ?? null, docId: slot.doc?.id || null })) },
    row("wages", (slot) => slot.values.wages),
    row("rent", (slot) => slot.values.rent),
    row("freelance", (slot) => slot.values.freelance),
    row("other", (slot) => slot.values.other),
    row("stamp", (slot) => slot.values.stamp),
    row("totalWithholding", (slot) => slot.values.totalWithholding),
    { key: "sgkEmployee", cells: slots.map((slot) => ({ value: slot.payroll?.employeeShare ?? null, docId: slot.doc?.id || null })) },
    { key: "sgkEmployer", cells: slots.map((slot) => ({ value: slot.payroll?.employerShare ?? null, docId: slot.doc?.id || null })) },
    { key: "incentives", cells: slots.map((slot) => ({ value: slot.payroll?.incentive ?? null, docId: slot.doc?.id || null })) },
    row("payable", (slot) => slot.values.payable),
  ];
  return { columns: months, rows };
}

export function buildKdv2({ docs, fieldsByDoc, year }) {
  const slots = months.map((column) => {
    const doc = findDoc(docs, "KDV2", year, column.key);
    return { doc, values: doc ? kdv2Values(doc, fieldsByDoc?.get(doc.id)) : null };
  });
  const row = (key, pick) => ({ key, cells: slots.map((slot) => ({ value: slot.values ? pick(slot.values) : null, docId: slot.doc?.id || null })) });
  return {
    columns: months,
    rows: [
      row("kdv2Rate1", (v) => v.byRate.r1),
      row("kdv2Rate10", (v) => v.byRate.r10),
      row("kdv2Rate20", (v) => v.byRate.r20),
      row("kdv2Tevkifat2", (v) => v.tevkifat.t2),
      row("kdv2Tevkifat7", (v) => v.tevkifat.t7),
      row("kdv2Tevkifat9", (v) => v.tevkifat.t9),
      row("kdv2Total", (v) => v.total),
      row("payable", (v) => v.payable),
    ],
  };
}

export function buildGecici({ docs, fieldsByDoc, year }) {
  const columns = [1, 2, 3, 4].map((q) => ({ key: q, label: q }));
  const slots = columns.map((column) => {
    const doc =
      docs.find(
        (item) =>
          (item.doc_type === "KURUM_GECICI" || item.doc_type === "GELIR_GECICI") &&
          Number(item.period_year) === Number(year) &&
          (Number(item.period_quarter) === column.key ||
            (!item.period_quarter && Math.ceil(Number(item.period_month) / 3) === column.key))
      ) || null;
    return { doc, values: doc ? geciciValues(doc, fieldsByDoc?.get(doc.id)) : null };
  });
  const row = (key, pick) => ({ key, cells: slots.map((slot) => ({ value: slot.values ? pick(slot.values) : null, docId: slot.doc?.id || null })) });
  return {
    columns,
    rows: [
      row("accountingProfit", () => null),
      row("matrah", () => null),
      row("kkeg", (v) => v.kkeg),
      row("calculated", (v) => v.calculated),
      row("previous", (v) => v.previous),
      row("payable", (v) => v.payable),
    ],
  };
}

export function buildKurumlar({ docs, fieldsByDoc, years = [] }) {
  const columns = years.map((y) => ({ key: y, label: y }));
  const slots = years.map((year) => {
    const doc =
      docs.find((item) => (item.doc_type === "KURUMLAR" || item.doc_type === "GELIR") && Number(item.period_year) === Number(year)) ||
      null;
    return { doc, values: doc ? kurumlarValues(doc, fieldsByDoc?.get(doc.id)) : null };
  });
  const row = (key, pick) => ({ key, cells: slots.map((slot) => ({ value: slot.values ? pick(slot.values) : null, docId: slot.doc?.id || null })) });
  return {
    columns,
    rows: [
      row("netSales", (v) => v.netSales),
      row("accountingProfit", (v) => v.accountingProfit),
      row("kkeg", (v) => v.kkeg),
      row("matrah", (v) => v.matrah),
      row("paidProvisional", (v) => v.paidProvisional),
      row("calculated", (v) => v.accrued),
      row("payable", (v) => v.payable),
    ],
  };
}