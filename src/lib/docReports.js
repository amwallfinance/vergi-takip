// Monthly report figures taken straight from the values extracted out of the
// uploaded documents (perekende fiş + fatura + beyanname + bordro), instead of
// forecast estimates. Every amount falls back to the document's own fields:
// net_amount / kdv_amount / stopaj_amount / total_amount.

import { DECLARATION_TYPES, DOC_TYPES } from "./documents";
import { computePayroll } from "./payroll";

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const SALES_TYPES = ["sales_invoice", "retail_receipt"];
const KDV_DECL_TYPES = ["kdv1_declaration", "kdv2_declaration"];

const TAX_DECL_KEYS = {
  muhtasar_declaration: "declaredMuhtasar",
  sgk_declaration: "declaredSgk",
  damga_declaration: "declaredDamga",
  gecici_vergi_declaration: "declaredGecici",
  kurumlar_declaration: "declaredKurumlar",
  kv_artirim_declaration: "declaredOther",
  kdv_artirim_declaration: "declaredOther",
  stok_beyan_declaration: "declaredOther",
  gekap_declaration: "declaredOther",
};

export function docYear(doc) {
  if (doc.period_year) return num(doc.period_year);
  if (doc.doc_date) {
    const d = new Date(doc.doc_date);
    return Number.isNaN(d.getTime()) ? null : d.getFullYear();
  }
  return null;
}

export function docMonth(doc) {
  if (doc.period_month) return Math.floor(num(doc.period_month));
  if (doc.doc_date) {
    const d = new Date(doc.doc_date);
    return Number.isNaN(d.getTime()) ? null : d.getMonth() + 1;
  }
  return null;
}

// The four amounts extracted from a document, with total derived when the
// extraction did not fill it in.
export function docAmounts(doc) {
  const net = num(doc.net_amount);
  const kdv = num(doc.kdv_amount);
  const stopaj = num(doc.stopaj_amount);
  const total = num(doc.total_amount) || net + kdv;
  return { net, kdv, stopaj, total };
}

export function docsForYear(documents = [], year) {
  return documents.filter((doc) => docYear(doc) === num(year));
}

function emptyRow(month) {
  return {
    month,
    docs: 0,
    confirmed: 0,
    salesNet: 0,
    salesKdv: 0,
    purchaseNet: 0,
    purchaseKdv: 0,
    rentBase: 0,
    rentKdv: 0,
    stopaj: 0,
    payrollGross: 0,
    payrollNet: 0,
    payrollSgk: 0,
    payrollCost: 0,
    headcount: 0,
    gross: 0,
    sgkEmployee: 0,
    sgkEmployer: 0,
    incomeTax: 0,
    stampTax: 0,
    declaredKdv: 0,
    declaredMuhtasar: 0,
    declaredSgk: 0,
    declaredDamga: 0,
    declaredGecici: 0,
    declaredKurumlar: 0,
    declaredOther: 0,
    kdvOutput: 0,
    kdvInput: 0,
    kdvPayable: 0,
    kdvCarry: 0,
    profit: 0,
    taxRate: 0,
    estimatedTax: 0,
    total: 0,
    governmentTotal: 0,
    rentSource: "none",
  };
}

// Payroll from the uploaded payroll files; when a month has no payroll file the
// employee records are used so the tab is never empty.
function payrollFallback(employees = [], settings, year, month) {
  const monthEnd = new Date(Number(year), month, 0);
  return employees
    .filter((e) => e.status !== "passive")
    .filter((e) => {
      if (!e.hire_date) return true;
      const hire = new Date(e.hire_date);
      return Number.isNaN(hire.getTime()) || hire <= monthEnd;
    })
    .reduce(
      (acc, employee) => {
        const calc = computePayroll(employee, settings);
        return {
          headcount: acc.headcount + 1,
          gross: acc.gross + calc.gross,
          incomeTax: acc.incomeTax + calc.incomeTax,
          stampTax: acc.stampTax + calc.stampTax,
          sgkEmployee: acc.sgkEmployee + calc.sgkEmployee,
          sgkEmployer: acc.sgkEmployer + calc.sgkEmployer,
          payrollNet: acc.payrollNet + calc.net,
          payrollCost: acc.payrollCost + calc.employerCost,
          payrollSgk: acc.payrollSgk + calc.sgkEmployer + calc.sgkEmployee,
        };
      },
      {
        headcount: 0,
        gross: 0,
        incomeTax: 0,
        stampTax: 0,
        sgkEmployee: 0,
        sgkEmployer: 0,
        payrollNet: 0,
        payrollCost: 0,
        payrollSgk: 0,
      }
    );
}

export function buildDocMonthlyRows({ year, documents = [], employees = [], settings = null }) {
  const yearDocs = docsForYear(documents, year);
  const rate = num(settings?.corporate_tax_rate) || 25;
  const rows = [];

  for (let month = 1; month <= 12; month += 1) {
    const monthDocs = yearDocs.filter((doc) => docMonth(doc) === month);
    const row = emptyRow(month);
    row.docs = monthDocs.length;
    row.confirmed = monthDocs.filter((doc) => doc.status === "confirmed").length;

    let rentDocs = 0;
    let payrollDocs = 0;

    monthDocs.forEach((doc) => {
      const amounts = docAmounts(doc);
      const type = doc.doc_type || "other";

      if (SALES_TYPES.includes(type)) {
        row.salesNet += amounts.net;
        row.salesKdv += amounts.kdv;
      } else if (type === "purchase_invoice") {
        row.purchaseNet += amounts.net;
        row.purchaseKdv += amounts.kdv;
      } else if (type === "rent_receipt") {
        rentDocs += 1;
        row.rentBase += amounts.net;
        row.rentKdv += amounts.kdv;
        row.stopaj += amounts.stopaj;
      } else if (type === "payroll") {
        payrollDocs += 1;
        row.payrollGross += amounts.net;
        row.incomeTax += amounts.stopaj;
        row.payrollCost += amounts.total;
        row.payrollNet += Math.max(amounts.total - amounts.stopaj, 0);
      } else if (KDV_DECL_TYPES.includes(type)) {
        row.declaredKdv += num(doc.kdv_amount) || amounts.total;
      } else if (TAX_DECL_KEYS[type]) {
        row[TAX_DECL_KEYS[type]] += num(doc.total_amount) || num(doc.net_amount);
      }
    });

    if (!payrollDocs) {
      const fallback = payrollFallback(employees, settings, year, month);
      row.headcount = fallback.headcount;
      row.gross = fallback.gross;
      row.incomeTax = fallback.incomeTax;
      row.stampTax = fallback.stampTax;
      row.sgkEmployee = fallback.sgkEmployee;
      row.sgkEmployer = fallback.sgkEmployer;
      row.payrollNet = fallback.payrollNet;
      row.payrollCost = fallback.payrollCost;
      row.payrollSgk = fallback.payrollSgk;
    } else {
      row.gross = row.payrollGross;
      row.headcount = payrollDocs;
    }

    row.rentSource = rentDocs ? "documents" : "none";
    row.kdvOutput = row.salesKdv;
    row.kdvInput = row.purchaseKdv + row.rentKdv;

    const derivedPayable = Math.max(row.salesKdv - row.purchaseKdv - row.rentKdv, 0);
    const derivedCarry = Math.max(row.purchaseKdv + row.rentKdv - row.salesKdv, 0);
    row.kdvPayable = row.declaredKdv > 0 ? row.declaredKdv : derivedPayable;
    row.kdvCarry = row.declaredKdv > 0 ? 0 : derivedCarry;

    const declaredTaxes =
      row.declaredMuhtasar +
      row.declaredSgk +
      row.declaredDamga +
      row.declaredGecici +
      row.declaredKurumlar +
      row.declaredOther;

    row.total = row.kdvPayable + row.stopaj + declaredTaxes;
    row.governmentTotal = row.total + row.payrollSgk;
    row.profit = row.salesNet - row.purchaseNet - row.rentBase - row.payrollCost;
    row.taxRate = rate;
    row.estimatedTax = row.profit > 0 ? (row.profit * rate) / 100 : 0;

    rows.push(row);
  }

  return rows;
}

export const DOC_TOTAL_KEYS = [
  "docs",
  "confirmed",
  "salesNet",
  "salesKdv",
  "purchaseNet",
  "purchaseKdv",
  "rentBase",
  "rentKdv",
  "stopaj",
  "payrollGross",
  "payrollNet",
  "payrollSgk",
  "payrollCost",
  "headcount",
  "gross",
  "sgkEmployee",
  "sgkEmployer",
  "incomeTax",
  "stampTax",
  "declaredKdv",
  "declaredMuhtasar",
  "declaredSgk",
  "declaredDamga",
  "declaredGecici",
  "declaredKurumlar",
  "declaredOther",
  "kdvOutput",
  "kdvInput",
  "kdvPayable",
  "kdvCarry",
  "profit",
  "estimatedTax",
  "total",
  "governmentTotal",
];

export function docYearTotals(rows = []) {
  const totals = {};
  DOC_TOTAL_KEYS.forEach((key) => {
    totals[key] = rows.reduce((acc, row) => acc + num(row[key]), 0);
  });
  return totals;
}

// One line per document type on file this year, with the amounts extracted
// from those files.
export function docTypeBreakdown({ documents = [], year } = {}) {
  const map = new Map();
  docsForYear(documents, year).forEach((doc) => {
    const key = doc.doc_type || "other";
    if (!map.has(key)) {
      map.set(key, { doc_type: key, count: 0, confirmed: 0, net: 0, kdv: 0, stopaj: 0, total: 0 });
    }
    const entry = map.get(key);
    const amounts = docAmounts(doc);
    entry.count += 1;
    if (doc.status === "confirmed") entry.confirmed += 1;
    entry.net += amounts.net;
    entry.kdv += amounts.kdv;
    entry.stopaj += amounts.stopaj;
    entry.total += amounts.total;
  });

  const ordered = DOC_TYPES.filter((type) => map.has(type));
  return ordered.map((type) => map.get(type));
}

export function docTypeTotals(rows = []) {
  return rows.reduce(
    (acc, row) => ({
      count: acc.count + num(row.count),
      confirmed: acc.confirmed + num(row.confirmed),
      net: acc.net + num(row.net),
      kdv: acc.kdv + num(row.kdv),
      stopaj: acc.stopaj + num(row.stopaj),
      total: acc.total + num(row.total),
    }),
    { count: 0, confirmed: 0, net: 0, kdv: 0, stopaj: 0, total: 0 }
  );
}

export function isDeclarationType(type) {
  return DECLARATION_TYPES.includes(type);
}