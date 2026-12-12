// Payroll reports: employee rows of the MUHSGK (Muhtasar ve Prim Hizmet)
// declaration, with the SGK shares of the period's SgkRate and the incentive of
// the matching TesvikRule. No rate is hardcoded.
import { parseNumber } from "./format";
import { fval, num } from "./reportFields";
import { rateOn, periodDate, sgkRateFor } from "./reportContext";
import { allocatePayroll, hizmetRows, sgkSign, tahakkukTotals } from "./sgk";

const EMPLOYEE_KEYS = {
  name: ["name", "ad_soyad", "adsoyad", "adi_soyadi", "employee", "personel"],
  tckn: ["tckn", "tc", "tc_kimlik", "tcno"],
  days: ["days", "gun", "prim_gun", "prim_gunu", "gun_sayisi"],
  pek: ["pek", "prime_esas", "prime_esas_kazanc", "kazanc", "matrah", "brut"],
  incomeTax: ["income_tax", "gelir_vergisi", "gv", "stopaj_gelir"],
  stamp: ["stamp", "damga", "damga_vergisi", "dv"],
  incentive: ["incentive", "tesvik", "tesvik_tutari", "prim_indirim"],
  kanun: ["kanun", "kanun_no", "law", "tesvik_kanun"],
  exit: ["exit", "cikis", "ayrilma", "cikis_tarihi"],
  hire: ["hire", "giris", "ise_giris", "giris_tarihi"],
};

const norm = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");

function lineValue(line, keys) {
  const values = line?.values || [];
  const hit = values.find((item) => {
    const code = norm(item.code);
    return keys.some((key) => code === norm(key) || code.includes(norm(key)));
  });
  if (hit) return hit.value;
  const byLabel = values.find((item) => keys.some((key) => norm(item.label).includes(norm(key))));
  return byLabel ? byLabel.value : null;
}

export function employeeRows(lines = []) {
  return (lines || [])
    .filter((line) => line.line_type === "employee")
    .map((line) => ({
      id: line.id,
      page: line.page || null,
      name: lineValue(line, EMPLOYEE_KEYS.name) || "",
      tckn: String(lineValue(line, EMPLOYEE_KEYS.tckn) || "").replace(/\D/g, ""),
      days: parseNumber(lineValue(line, EMPLOYEE_KEYS.days)),
      pek: parseNumber(lineValue(line, EMPLOYEE_KEYS.pek)),
      declaredIncomeTax: lineValue(line, EMPLOYEE_KEYS.incomeTax) === null ? null : parseNumber(lineValue(line, EMPLOYEE_KEYS.incomeTax)),
      declaredStamp: lineValue(line, EMPLOYEE_KEYS.stamp) === null ? null : parseNumber(lineValue(line, EMPLOYEE_KEYS.stamp)),
      declaredIncentive: lineValue(line, EMPLOYEE_KEYS.incentive) === null ? null : parseNumber(lineValue(line, EMPLOYEE_KEYS.incentive)),
      kanunNo: String(lineValue(line, EMPLOYEE_KEYS.kanun) || ""),
      hireDate: lineValue(line, EMPLOYEE_KEYS.hire),
      exitDate: lineValue(line, EMPLOYEE_KEYS.exit),
    }))
    .filter((row) => row.name || row.pek);
}

export const maskTckn = (tckn) => (tckn ? `*******${String(tckn).slice(-4)}` : "");

function incentiveFor(employee, pek, days, employerShare, tesvikRules, year, month) {
  if (employee.declaredIncentive !== null) return employee.declaredIncentive;
  const rule = tesvikRules.find(
    (item) =>
      employee.kanunNo &&
      String(item.kanun_no) === String(employee.kanunNo) &&
      rateOn([item], periodDate(year, month))
  );
  if (!rule) return 0;
  let amount = 0;
  if (rule.method === "percent_points_of_PEK") amount = (pek * num(rule.value)) / 100;
  else if (rule.method === "daily_amount_min_wage_based") amount = num(rule.value) * num(days);
  else if (rule.method === "full_employer_share") amount = employerShare;
  if (num(rule.cap) > 0) amount = Math.min(amount, num(rule.cap));
  return amount;
}

export function computeEmployeeMonth(employee, { sgk, tesvikRules, year, month }) {
  const pek = num(employee.pek);
  const days = num(employee.days);
  const employeeShare = (pek * (sgk.employee + sgk.employeeUnemployment)) / 100;
  const employerShare = (pek * (sgk.employer + sgk.employerUnemployment)) / 100;
  const incomeTax = employee.declaredIncomeTax === null ? null : num(employee.declaredIncomeTax);
  const stamp = employee.declaredStamp === null ? null : num(employee.declaredStamp);
  const incentive = incentiveFor(employee, pek, days, employerShare, tesvikRules, year, month);
  const net =
    incomeTax === null && stamp === null
      ? null
      : pek - employeeShare - num(incomeTax) - num(stamp);
  const totalCost = pek + employerShare - incentive;
  return {
    pek,
    days,
    employeeShare,
    employerShare,
    incomeTax,
    stamp,
    incentive,
    net,
    totalCost,
    costPerDay: days > 0 ? totalCost / days : null,
  };
}

// The service list is the employee source when the month has one: ASIL and EK
// add up, İPTAL subtracts, merged per social security number.
function mergeHizmetRows(docs = [], linesByDoc) {
  const map = new Map();
  docs.forEach((doc) => {
    const sign = sgkSign(doc);
    hizmetRows(linesByDoc?.get(doc.id) || []).forEach((row) => {
      const key = row.tckn || `${row.name}-${row.index}`;
      const current =
        map.get(key) || {
          id: key,
          tckn: row.tckn,
          name: row.name,
          days: 0,
          pek: 0,
          hireDate: row.hireDate,
          exitDate: row.exitDate,
          exitCode: row.exitCode,
          missingCode: row.missingCode,
        };
      current.days += sign * num(row.days);
      current.pek += sign * num(row.pek);
      map.set(key, current);
    });
  });
  return [...map.values()].filter((row) => row.days > 0 || row.pek > 0);
}

// ASIL and EK add up, İPTAL subtracts; the totals are the real premium amounts.
function sumTahakkuk(docs = [], fieldsByDoc) {
  if (!docs.length) return null;
  const total = { toplamPrim: 0, issizlik: 0, indirim: 0, odenecek: 0, kisi: 0, gun: 0, pek: 0 };
  let any = false;
  docs.forEach((doc) => {
    const totals = tahakkukTotals(fieldsByDoc?.get(doc.id) || []);
    const sign = sgkSign(doc);
    Object.keys(total).forEach((key) => {
      if (totals[key] !== null && totals[key] !== undefined) {
        total[key] += sign * num(totals[key]);
        any = true;
      }
    });
  });
  return any ? total : null;
}

// Payroll of every month of the year, from the approved MUHSGK declarations.
export function buildPayroll({ docs = [], linesByDoc, fieldsByDoc, sgkRates = [], taxSettings = {}, tesvikRules = [], year }) {
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    docId: null,
    employees: [],
    totals: { pek: 0, days: 0, employeeShare: 0, employerShare: 0, incomeTax: 0, stamp: 0, incentive: 0, totalCost: 0, net: 0 },
  }));

  docs
    .filter((doc) => doc.doc_type === "MUHSGK" && Number(doc.period_year) === Number(year) && doc.period_month)
    .forEach((doc) => {
      const slot = months[Number(doc.period_month) - 1];
      if (!slot) return;
      slot.docId = doc.id;
      const sgk = sgkRateFor(sgkRates, taxSettings, year, doc.period_month);
      slot.employees = employeeRows(linesByDoc?.get(doc.id) || []).map((employee) => ({
        ...employee,
        docId: doc.id,
        ...computeEmployeeMonth(employee, { sgk, tesvikRules, year, month: doc.period_month }),
      }));
      slot.employees.forEach((row) => {
        const t = slot.totals;
        t.pek += num(row.pek);
        t.days += num(row.days);
        t.employeeShare += num(row.employeeShare);
        t.employerShare += num(row.employerShare);
        t.incomeTax += num(row.incomeTax);
        t.stamp += num(row.stamp);
        t.incentive += num(row.incentive);
        t.totalCost += num(row.totalCost);
        t.net += num(row.net);
      });
      slot.hasLines = slot.employees.length > 0;
      slot.declared = {
        pek: fval(fieldsByDoc?.get(doc.id), "635"),
        sgkTotal: fval(fieldsByDoc?.get(doc.id), "641"),
        unemployment: fval(fieldsByDoc?.get(doc.id), "644"),
        reductions: fval(fieldsByDoc?.get(doc.id), "642") || 0,
      };
      slot.source = "MUHSGK";
    });

  // When the month has a Sigortalı Hizmet Listesi, it is the employee source and
  // its accrual slip gives the real premium amounts and the incentive.
  months.forEach((slot) => {
    const monthDocs = docs.filter(
      (doc) => Number(doc.period_year) === Number(year) && Number(doc.period_month) === slot.month
    );
    const hizmetDocs = monthDocs.filter((doc) => doc.doc_type === "SGK_HIZMET");
    if (!hizmetDocs.length) return;

    const rows = mergeHizmetRows(hizmetDocs, linesByDoc);
    if (!rows.length) return;

    const tahakkuk = sumTahakkuk(
      monthDocs.filter((doc) => doc.doc_type === "SGK_TAHAKKUK"),
      fieldsByDoc
    );
    const sgk = sgkRateFor(sgkRates, taxSettings, year, slot.month);
    const employeeRate = num(sgk.employee) + num(sgk.employeeUnemployment) || 15;

    slot.docId = hizmetDocs[0].id;
    slot.employees = tahakkuk
      ? allocatePayroll(rows, tahakkuk, employeeRate).map((row) => ({ ...row, docId: slot.docId }))
      : rows.map((row) => {
          const calc = computeEmployeeMonth(
            { ...row, declaredIncomeTax: null, declaredStamp: null },
            { sgk, tesvikRules, year, month: slot.month }
          );
          return { ...row, ...calc, docId: slot.docId };
        });

    slot.totals = {
      pek: 0,
      days: 0,
      employeeShare: 0,
      employerShare: 0,
      incomeTax: 0,
      stamp: 0,
      incentive: 0,
      totalCost: 0,
      net: 0,
    };
    slot.employees.forEach((row) => {
      const t = slot.totals;
      t.pek += num(row.pek);
      t.days += num(row.days);
      t.employeeShare += num(row.employeeShare);
      t.employerShare += num(row.employerShare);
      t.incomeTax += num(row.incomeTax);
      t.stamp += num(row.stamp);
      t.incentive += num(row.incentive);
      t.totalCost += num(row.totalCost);
      t.net += num(row.net);
    });
    slot.hasLines = true;
    slot.source = "SGK_HIZMET";
    slot.tahakkuk = tahakkuk;
  });

  return months;
}

// S01: per-employee employer share + incentives must equal the SGK totals of
// the same MUHSGK, within the configured tolerance.
export function reconcileS01(months = [], tolerance = 1) {
  return months
    .filter((slot) => slot.hasLines)
    .map((slot) => {
      const hasDeclared =
        slot.declared && (slot.declared.sgkTotal !== null || slot.declared.unemployment !== null);
      const declared = hasDeclared
        ? num(slot.declared.sgkTotal) + num(slot.declared.unemployment) - num(slot.declared.reductions)
        : null;
      const computed = slot.totals.employerShare + slot.totals.incentive;
      return {
        month: slot.month,
        docId: slot.docId,
        declared,
        computed,
        difference: declared === null ? null : computed - declared,
        ok: declared === null ? null : Math.abs(computed - declared) <= num(tolerance),
      };
    });
}

export function payrollYearMatrix(months = []) {
  const map = new Map();
  months.forEach((slot) => {
    slot.employees.forEach((row) => {
      const key = row.tckn || row.name;
      if (!key) return;
      const entry =
        map.get(key) ||
        { key, name: row.name, tckn: row.tckn, months: {}, totalCost: 0, totalDays: 0, totalPek: 0, totalIncentive: 0 };
      entry.months[slot.month] = { ...row, docId: slot.docId };
      entry.totalCost += num(row.totalCost);
      entry.totalDays += num(row.days);
      entry.totalPek += num(row.pek);
      entry.totalIncentive += num(row.incentive);
      map.set(key, entry);
    });
  });
  return [...map.values()].sort((a, b) => b.totalCost - a.totalCost);
}