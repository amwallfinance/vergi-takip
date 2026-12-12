// Deterministic readers for the boxes of each declaration type.
// Nothing here calculates a tax: it only picks and adds values printed on the
// approved document (or derives a base from a printed VAT amount arithmetically).
import { parseNumber } from "./format";

export const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// Map of box code -> extracted field.
export function fieldMap(extracted) {
  const map = new Map();
  (extracted?.fields || []).forEach((field) => {
    if (field?.code) map.set(field.code, field);
  });
  return map;
}

// A single box as a number, or null when the box is empty/not read.
export function fval(map, code) {
  const field = map?.get(code);
  if (!field || field.value === null || field.value === undefined || field.value === "") return null;
  const n = parseNumber(field.value);
  return Number.isFinite(n) ? n : null;
}

// Sum of the boxes that were read; null when none of them was.
export function fsum(map, codes = []) {
  let total = 0;
  let any = false;
  codes.forEach((code) => {
    const value = fval(map, code);
    if (value !== null) {
      total += value;
      any = true;
    }
  });
  return any ? total : null;
}

export const add = (a, b) => (a === null || a === undefined ? b ?? null : b === null || b === undefined ? a : a + b);
export const pct = (part, whole) => (part === null || !whole ? null : (part / whole) * 100);

const KDV1_CALCULATED = [
  "1015A1.1.01",
  "1015A1.1.02",
  "1015A1.1.03",
  "1015A1.1.04",
  "1015A1.1.05",
  "1015A1.1.06",
  "1015A1.1.07",
  "1015A1.1.08",
  "1015A1.1.09",
];
const KDV1_DEDUCTIONS = [
  "1015A1.4.02",
  "1015A1.4.03",
  "1015A1.4.04",
  "1015A1.4.05",
  "1015A1.4.06",
  "1015A1.4.07",
  "1015A1.4.08",
  "1015A1.4.09",
  "1015A1.4.10",
  "1015A1.4.11",
  "1015A1.4.12",
  "1015A1.4.13",
  "1015A1.4.14",
];

// Sales base derived arithmetically from the printed VAT of each rate.
function derivedSalesBase(map) {
  const pairs = [
    ["1015A1.1.01", 1],
    ["1015A1.1.02", 8],
    ["1015A1.1.03", 18],
    ["1015A1.1.08", 20],
    ["1015A1.1.09", 10],
  ];
  let total = 0;
  let any = false;
  pairs.forEach(([code, rate]) => {
    const vat = fval(map, code);
    if (vat !== null) {
      total += (vat / rate) * 100;
      any = true;
    }
  });
  return any ? total : null;
}

export function kdv1Values(doc, map) {
  const calculated = fsum(map, KDV1_CALCULATED);
  const purchases = {
    r1: fval(map, "1015A1.4.02"),
    r10: fval(map, "1015A1.4.09"),
    r20: fval(map, "1015A1.4.08"),
  };
  const purchaseBase = {
    r1: purchases.r1 === null ? null : (purchases.r1 / 1) * 100,
    r10: purchases.r10 === null ? null : (purchases.r10 / 10) * 100,
    r20: purchases.r20 === null ? null : (purchases.r20 / 20) * 100,
  };
  const purchaseBaseTotal = [purchaseBase.r1, purchaseBase.r10, purchaseBase.r20].some((v) => v !== null)
    ? [purchaseBase.r1, purchaseBase.r10, purchaseBase.r20].reduce((sum, v) => sum + (v || 0), 0)
    : null;

  // POS BİLGİLERİ: the printed card sales total of the declaration, when the form
  // carries that section. Compared with the uploaded POS reports (rule K07b).
  const cardSales = fval(map, "11111");
  const carriedIn = fval(map, "1015A1.4.01");
  const deductions = fsum(map, KDV1_DEDUCTIONS);
  const payable = fval(map, "1015A1.5.2") ?? (doc?.total_amount != null ? num(doc.total_amount) : null);
  // The closing lines are READ from the declaration, never calculated:
  // 1015A1.7.01 "Sonraki Döneme Devreden Katma Değer Vergisi",
  // 1015A1.7.02 "Devrolunan (Eski Mükellef)",
  // 1015A1.7.03 "Ödenmesi Gereken Katma Değer Vergisi".
  const carriedOut = fval(map, "1015A1.7.01");
  const transferredIn = fval(map, "1015A1.7.02");
  const payableVat =
    fval(map, "1015A1.7.03") ?? fval(map, "1015A1.5.2") ?? (doc?.total_amount != null ? num(doc.total_amount) : null);
  const matrah =
    doc?.net_amount !== null && doc?.net_amount !== undefined && num(doc.net_amount) !== 0
      ? num(doc.net_amount)
      : derivedSalesBase(map);

  return {
    matrah,
    calculated,
    purchaseBase,
    purchaseBaseTotal,
    purchaseVatTotal: [purchases.r1, purchases.r10, purchases.r20].some((v) => v !== null)
      ? [purchases.r1, purchases.r10, purchases.r20].reduce((sum, v) => sum + (v || 0), 0)
      : null,
    carriedIn,
    deductions,
    carriedOut,
    transferredIn,
    payableVat,
    payable,
    cardSales,
    purchases,
  };
}

// Total card sales of a POS report (VAT included), read from the document header
// or from the box when an older record has no header value.
export function posValues(doc, map) {
  const header = doc?.card_sales_total;
  const value = header !== null && header !== undefined ? num(header) : fval(map, "POS.TOPLAM");
  return { total: value };
}

const WAGE_BOXES = ["1003A.1.01", "1003A.1.02", "1003A.1.03", "1003A.1.04", "1003A.1.05", "1003A.1.06", "1003A.1.07", "1003A.1.12"];

export function muhsgkValues(doc, map) {
  const wages = fsum(map, WAGE_BOXES);
  const rent = fsum(map, ["1003A.1.09"]);
  const freelance = fsum(map, ["1003A.1.08"]);
  const other = fsum(map, ["1003A.1.10", "1003A.1.11", "1003A.1.13", "1003A.1.14"]);
  const stamp = fsum(map, ["1003A.1.99"]);
  // Terkin lines printed on the declaration: total withholding, the amount
  // cancelled (4691 / 5746 / 4447) and what is left to pay after it.
  const totalPrinted = fval(map, "1003A.2.3.01");
  const terkin = fval(map, "1003A.2.3.02");
  const terkinAfter = fval(map, "1003A.2.3.03");
  const totalComputed = [wages, rent, freelance, other].some((v) => v !== null)
    ? [wages, rent, freelance, other].reduce((sum, v) => sum + (v || 0), 0)
    : doc?.stopaj_amount != null
      ? num(doc.stopaj_amount)
      : null;
  const totalWithholding = totalPrinted ?? totalComputed;
  // A declaration read before this line existed: derive it from the same rule.
  const terkinAfterValue =
    terkinAfter ?? (totalWithholding === null ? null : totalWithholding - (terkin ?? 0));
  return {
    wages,
    rent,
    freelance,
    other,
    stamp,
    totalWithholding,
    terkin,
    terkinAfter: terkinAfterValue,
    payable: doc?.total_amount != null ? num(doc.total_amount) : null,
  };
}

export function kdv2Values(doc, map) {
  const byRate = {
    r1: fval(map, "1217011"),
    r8: fval(map, "1217012"),
    r18: fval(map, "1217013"),
    r10: fval(map, "1217016"),
    r20: fval(map, "1217015"),
  };
  const tevkifat = {
    t2: fval(map, "12170141"),
    t7: fval(map, "12170142"),
    t4: fval(map, "12170143"),
    t3: fval(map, "12170144"),
    t5: fval(map, "12170145"),
    t9: fval(map, "12170146"),
  };
  return {
    byRate,
    tevkifat,
    total: fval(map, "121701") ?? (doc?.kdv_amount != null ? num(doc.kdv_amount) : null),
    payable: doc?.total_amount != null ? num(doc.total_amount) : null,
  };
}

export function geciciValues(doc, map) {
  return {
    kkeg: fval(map, "12180"),
    pastLosses: fval(map, "12187"),
    calculated: fval(map, "12184"),
    previous: fval(map, "012191"),
    payable: fval(map, "12186") ?? (doc?.total_amount != null ? num(doc.total_amount) : null),
  };
}

export function kurumlarValues(doc, map) {
  const at = (code) => fval(map, code);
  return {
    payable:
      at("KUR.P4.ODENECEK_KV") ?? at("1.21") ?? at("1.27") ?? (doc?.total_amount != null ? num(doc.total_amount) : null),
    paidProvisional: at("KUR.P4.MAHSUP_GECICI") ?? at("1.26"),
    extra: at("1.28"),
    accrued: at("KUR.P4.HESAPLANAN_KV") ?? at("1.29"),
    netSales: at("KUR.P7.NET_SATISLAR.CUR"),
    accountingProfit: at("KUR.P7.DONEM_KARI.CUR"),
    kkeg: at("KUR.P2.KKEG"),
    matrah: at("KUR.P2.GENEL_ORANA_TABI_MATRAH") ?? at("KUR.P4.MATRAH"),
  };
}

// Counterparty rows of a BA/BS form (or any document carrying row data).
export function counterparties(doc, limit = 20) {
  const fromLines = (doc?.line_items || []).map((line) => ({
    name: line.description || line.counterparty_name || "",
    amount: num(line.total_amount ?? line.net_amount),
    docNumber: line.document_number || "",
  }));
  const fromExtra = (doc?.extra_fields || []).map((field) => ({
    name: field.label || "",
    amount: parseNumber(field.value),
    docNumber: "",
  }));
  return [...fromLines, ...fromExtra]
    .filter((row) => row.name && row.amount)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

export const docAmount = (doc) =>
  doc?.total_amount != null ? num(doc.total_amount) : doc?.kdv_amount != null ? num(doc.kdv_amount) : num(doc?.net_amount);