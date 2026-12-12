// Report "Şirketin gerçek maliyeti": ONLY the amounts payable to the state
// (GİB + SGK). Salaries, allowances and advances never enter this report.
// Per cell the source is ranked: accrual slip > approved declaration > calculated.
import { matchReceipt } from "./lateFilings";
import { periodDeadline } from "./reportPeriods";
import { kdv1Values, kdv2Values, muhsgkValues, geciciValues, kurumlarValues, num } from "./reportFields";
import { gibRows, isDamgaRow } from "./gib";
import { tahakkukTotals, sgkSign } from "./sgk";
import { buildPayroll } from "./payrollReport";
import { sgkRateFor } from "./reportContext";

export const STATE_ROWS = [
  { key: "kdv", group: "gib", kdv: true },
  { key: "kdv2", group: "gib", kdv: true },
  { key: "stopaj", group: "gib" },
  { key: "damga", group: "gib" },
  { key: "beyanDamga", group: "gib" },
  { key: "gecici", group: "gib" },
  { key: "annual", group: "gib" },
  { key: "penalties", group: "gib" },
  { key: "sgk", group: "sgk" },
];

// Information only: never added to the totals of the report.
export const SGK_SPLIT_ROWS = [{ key: "sgkEmployee" }, { key: "sgkEmployer" }, { key: "sgkIncentive" }];

const RANK = { slip: 3, decl: 2, calc: 1 };
const PENALTY = /CEZA|FAIZ|GECIKME/;
const emptyCells = () => Array.from({ length: 12 }, () => null);
const zeros = () => Array.from({ length: 12 }, () => 0);
const clampMonth = (month) => Math.min(Math.max(Number(month) || 0, 1), 12);
const digits = (value) => String(value ?? "").replace(/\D/g, "");

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Which state row the main tax of a GİB accrual slip feeds.
function slipKind(doc, linked) {
  const linkedType = linked?.doc_type;
  if (linkedType === "KDV1") return "kdv";
  if (linkedType === "KDV2") return "kdv2";
  if (linkedType === "MUHSGK") return "stopaj";
  if (linkedType === "KURUM_GECICI" || linkedType === "GELIR_GECICI") return "gecici";
  if (linkedType === "KURUMLAR" || linkedType === "GELIR") return "annual";
  const code = digits(doc?.ana_vergi_kodu).padStart(4, "0");
  if (code === "0015") return "kdv";
  if (code === "0003") return "stopaj";
  if (code === "0033") return "gecici";
  const name = String(doc?.ana_vergi_adi || "").toLocaleUpperCase("tr");
  if (/KURUMLAR/.test(name)) return "annual";
  if (/GELİR VERGİSİ/.test(name) && !/MUHTASAR/.test(name)) return "annual";
  return "kdv";
}

// Row of one printed line: the stamp duties have rows of their own.
function lineRow(row, kind) {
  if (isDamgaRow(row)) return "beyanDamga";
  if (row.tur === "TDMG" || row.tur === "DVER") return "damga";
  if (row.tur === "KDV") return kind === "kdv2" ? "kdv2" : "kdv";
  if (row.tur === "STPJ") return "stopaj";
  if (row.tur === "KGV") return "gecici";
  return kind;
}

export function buildStateMatrix({
  docs = [],
  fieldsByDoc,
  linesByDoc,
  receipts = [],
  calendar = [],
  sgkRates = [],
  taxSettings = {},
  tesvikRules = [],
  year,
  basis = "period",
  kdvIncluded = true,
  today = new Date(),
}) {
  const rows = STATE_ROWS.map((row) => ({ ...row, cells: emptyCells() }));
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const split = SGK_SPLIT_ROWS.map((row) => ({ ...row, cells: emptyCells() }));
  const splitByKey = new Map(split.map((row) => [row.key, row]));
  const docById = new Map(docs.map((doc) => [doc.id, doc]));
  const ruleFor = (type) => calendar.find((rule) => rule.doc_type === type && rule.active !== false);
  const sgkRule = ruleFor("SGK_TAHAKKUK");

  // The month a document is reported in: its period, or the month of its vade.
  const monthOf = (doc, deadline) => {
    if (basis === "payment") {
      if (deadline) {
        const stamp = deadline.getFullYear();
        if (stamp > Number(year)) return 12;
        if (stamp < Number(year)) return 1;
        return clampMonth(deadline.getMonth() + 1);
      }
      const offset = num(ruleFor(doc.doc_type)?.offset_months ?? 1);
      return clampMonth((Number(doc.period_month) || 12) + offset);
    }
    return clampMonth(Number(doc.period_month) || (doc.period_quarter ? Number(doc.period_quarter) * 3 : 12));
  };

  function put(key, month, value, opts = {}) {
    const row = byKey.get(key);
    const amount = num(value);
    if (!row || !month || !amount) return;
    const index = month - 1;
    const previous = row.cells[index];
    const rank = RANK[opts.source] || 1;
    if (previous && (RANK[previous.source] || 1) > rank) return;
    const merged = Boolean(previous) && (RANK[previous.source] || 1) === rank;
    row.cells[index] = {
      value: (merged ? previous.value : 0) + amount,
      docId: (merged && previous.docId) || opts.docId || null,
      deadline: opts.deadline || (merged ? previous.deadline : null),
      source: opts.source,
      receiptId: (merged && previous.receiptId) || opts.receiptId || null,
    };
  }

  function putSplit(key, month, value) {
    const row = splitByKey.get(key);
    if (!row || !month) return;
    row.cells[month - 1] = (row.cells[month - 1] || 0) + num(value);
  }

  // 1) GİB accrual slips: the proof of the debt and of its vade.
  docs
    .filter((doc) => doc.doc_type === "GIB_TAHAKKUK")
    .forEach((doc) => {
      const kind = slipKind(doc, docById.get(doc.linked_document));
      const slipDeadline = parseDate(doc.due_date);
      const receipt = matchReceipt(receipts, doc);
      const lines = gibRows(linesByDoc?.get(doc.id) || []);
      if (!lines.length) {
        put(kind, monthOf(doc, slipDeadline), doc.total_amount, {
          docId: doc.id,
          deadline: slipDeadline,
          source: "slip",
          receiptId: receipt?.id,
        });
        return;
      }
      lines.forEach((line) => {
        const deadline = parseDate(line.vade) || slipDeadline;
        const month = basis === "payment" ? monthOf(doc, deadline) : monthOf(doc, null);
        const target = PENALTY.test(`${line.tur} ${doc.ana_vergi_adi || ""}`) ? "penalties" : lineRow(line, kind);
        put(target, month, line.odenecek, {
          docId: doc.id,
          deadline,
          source: "slip",
          receiptId: receipt?.id,
        });
      });
    });

  // 2) SGK accrual slips: ASIL and EK add up, İPTAL is subtracted.
  const slipMonths = new Set();
  const slipTotals = new Map();
  docs
    .filter((doc) => doc.doc_type === "SGK_TAHAKKUK")
    .forEach((doc) => {
      const totals = tahakkukTotals(fieldsByDoc?.get(doc.id) || []);
      const sign = sgkSign(doc);
      const deadline = periodDeadline(sgkRule, doc.period_year, doc.period_month);
      const month = monthOf(doc, deadline);
      const receipt = matchReceipt(receipts, doc);
      put("sgk", month, sign * num(totals.odenecek), {
        docId: doc.id,
        deadline,
        source: "slip",
        receiptId: receipt?.id,
      });
      slipMonths.add(month);
      const entry = slipTotals.get(month) || { pek: 0, odenecek: 0, indirim: 0 };
      entry.pek += sign * num(totals.pek);
      entry.odenecek += sign * num(totals.odenecek);
      entry.indirim += sign * num(totals.indirim);
      slipTotals.set(month, entry);
    });

  // 3) Approved declarations: only the cells a slip did not already fill.
  docs.forEach((doc) => {
    const map = fieldsByDoc?.get(doc.id);
    const deadline = periodDeadline(ruleFor(doc.doc_type), doc.period_year, doc.period_month);
    const month = monthOf(doc, deadline);
    const receipt = matchReceipt(receipts, doc);
    const opts = { docId: doc.id, deadline, source: "decl", receiptId: receipt?.id };
    if (doc.doc_type === "KDV1") {
      put("kdv", month, kdv1Values(doc, map).payable, opts);
    } else if (doc.doc_type === "KDV2") {
      const values = kdv2Values(doc, map);
      put("kdv2", month, values.payable ?? values.total, opts);
    } else if (doc.doc_type === "MUHSGK") {
      put("stopaj", month, muhsgkValues(doc, map).terkinAfter, opts);
    } else if (doc.doc_type === "KURUM_GECICI" || doc.doc_type === "GELIR_GECICI") {
      put("gecici", month, geciciValues(doc, map).payable, opts);
    } else if (doc.doc_type === "KURUMLAR" || doc.doc_type === "GELIR") {
      put("annual", month, kurumlarValues(doc, map).payable, opts);
    }
  });

  // 4) No SGK slip for the month: the premium is calculated from the payroll.
  const payroll = buildPayroll({ docs, linesByDoc, fieldsByDoc, sgkRates, taxSettings, tesvikRules, year });
  payroll.forEach((slot) => {
    const totals = slot.totals;
    const computed = num(totals.employeeShare) + num(totals.employerShare) - num(totals.incentive);
    if (!slipMonths.has(slot.month) && computed > 0) {
      put("sgk", slot.month, computed, {
        docId: slot.docId,
        deadline: periodDeadline(sgkRule, year, slot.month),
        source: "calc",
      });
    }
    putSplit("sgkEmployee", slot.month, totals.employeeShare);
    putSplit("sgkEmployer", slot.month, totals.employerShare);
    putSplit("sgkIncentive", slot.month, totals.incentive);
  });

  // A slip without an employee list still shows its split: the employee share is
  // the rate applied to PEK, the rest is the employer share.
  slipTotals.forEach((entry, month) => {
    if (splitByKey.get("sgkEmployee").cells[month - 1] || !entry.pek) return;
    const rate = sgkRateFor(sgkRates, taxSettings, year, month);
    const employeeRate = num(rate.employee) + num(rate.employeeUnemployment) || 15;
    const employeeShare = (entry.pek * employeeRate) / 100;
    putSplit("sgkEmployee", month, employeeShare);
    putSplit("sgkEmployer", month, entry.odenecek - employeeShare);
    putSplit("sgkIncentive", month, entry.indirim);
  });

  // 5) Late interest and penalties printed on the payment receipts.
  receipts.forEach((receipt) => {
    const penalty = (receipt.extra_fields || [])
      .filter((field) => /faiz|ceza|gecikme/i.test(`${field.label} ${field.code}`))
      .reduce((sum, field) => sum + num(field.value), 0);
    if (penalty > 0) {
      put("penalties", clampMonth(Number(receipt.period_month) || 1), penalty, {
        docId: receipt.id,
        source: "slip",
        receiptId: receipt.id,
      });
    }
  });

  // Payment state of every cell, then the totals of the report.
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  rows.forEach((row) => {
    row.cells = row.cells.map((cell) => {
      if (!cell) return null;
      const state = cell.receiptId ? "paid" : cell.deadline && cell.deadline < startOfToday ? "late" : "unpaid";
      return { ...cell, state };
    });
    row.total = row.cells.reduce((sum, cell) => sum + (cell?.value || 0), 0);
    row.filled = row.cells.filter(Boolean).length;
    row.average = row.filled ? row.total / row.filled : null;
  });

  const monthlyTotal = zeros();
  const monthlyPaid = zeros();
  const seen = new Set();
  rows.forEach((row) => {
    if (row.kdv && !kdvIncluded) return;
    row.cells.forEach((cell, index) => {
      if (!cell) return;
      monthlyTotal[index] += cell.value;
      if (!cell.receiptId || seen.has(cell.receiptId)) return;
      seen.add(cell.receiptId);
      const receipt = receipts.find((item) => item.id === cell.receiptId);
      monthlyPaid[index] += num(receipt?.total_amount);
    });
  });

  const sum = (list) => list.reduce((acc, value) => acc + num(value), 0);
  const total = sum(monthlyTotal);
  const paid = sum(monthlyPaid);
  const months = monthlyTotal.filter((value) => value).length;

  return {
    rows,
    split,
    monthlyTotal,
    monthlyPaid,
    monthlyRemaining: monthlyTotal.map((value, index) => value - monthlyPaid[index]),
    totals: {
      total,
      paid,
      remaining: total - paid,
      average: months ? total / months : null,
    },
  };
}