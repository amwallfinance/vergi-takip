// Deterministic readers for the two SGK documents: the insured service list
// (SGK_HIZMET) and the premium accrual slip (SGK_TAHAKKUK). Nothing here calls
// AI: every figure comes from a box or a row a human can see on the screen.
import { parseAmount, parseNumber } from "./format";

export const PREMIUM_LINES = [
  { key: "KV", code: "SGK.KV", label: "Kısa Vadeli" },
  { key: "MYO", code: "SGK.MYO", label: "Malüllük Yaşlılık ve Ölüm" },
  { key: "GSS", code: "SGK.GSS", label: "Genel Sağlık" },
  { key: "ISSIZLIK", code: "SGK.ISSIZLIK", label: "İşsizlik" },
];

export const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// The readers accept either the field array of a declaration or the code -> field
// map the report loader builds, so both callers share the same rules.
const field = (fields, code) => {
  if (!fields) return null;
  if (fields instanceof Map) return fields.get(code) || null;
  return fields.find((item) => item.code === code) || null;
};

export const textOf = (fields, code) => {
  const found = field(fields, code);
  return found && found.value !== null && found.value !== undefined ? String(found.value).trim() : "";
};

export const amountOf = (fields, code) => {
  const found = field(fields, code);
  if (!found || found.value === "" || found.value === null || found.value === undefined) return null;
  const n = parseAmount(found.value);
  return Number.isFinite(n) ? n : null;
};

// ---- SGK_TAHAKKUK -----------------------------------------------------------
export function premiumLines(fields) {
  return PREMIUM_LINES.map((line) => ({
    ...line,
    pek: amountOf(fields, `${line.code}.PEK`),
    oran: amountOf(fields, `${line.code}.ORAN`),
    prim: amountOf(fields, `${line.code}.PRIM`)
  }));
}

export function tahakkukTotals(fields) {
  return {
    lines: premiumLines(fields),
    toplamPrim: amountOf(fields, "SGK.TOPLAM_PRIM"),
    indirimOran: amountOf(fields, "SGK.IND_ORAN"),
    indirim: amountOf(fields, "SGK.IND_TUTAR"),
    netPrim: amountOf(fields, "SGK.NET_PRIM"),
    issizlik: amountOf(fields, "SGK.ISSIZLIK_TUTARI"),
    odenecek: amountOf(fields, "SGK.ODENECEK"),
    kisi: amountOf(fields, "SGK.KISI_SAYISI"),
    gun: amountOf(fields, "SGK.GUN_SAYISI"),
    pek: amountOf(fields, "SGK.KV.PEK")
  };
}

// ASIL and EK add up, İPTAL is subtracted.
export const sgkSign = (doc) => {
  const text = String(doc?.mahiyet || "")
    .toUpperCase()
    .replace(/İ/g, "I")
    .replace(/\s+/g, "");
  return text.includes("IPTAL") ? -1 : 1;
};

// ---- SGK_HIZMET employee rows ----------------------------------------------
const lineValues = (line) => {
  const map = new Map();
  (line?.values || []).forEach((item) => {
    if (item?.code) map.set(String(item.code).toLowerCase(), item.value);
  });
  return map;
};

const lineAmount = (map, code) => {
  const raw = map.get(code);
  if (raw === "" || raw === null || raw === undefined) return 0;
  const n = parseAmount(raw);
  return Number.isFinite(n) ? n : 0;
};

export function hizmetRows(lines = []) {
  return (lines || [])
    .filter((line) => line.line_type === "employee")
    .map((line) => {
      const map = lineValues(line);
      const ucret = lineAmount(map, "ucret");
      const ikramiye = lineAmount(map, "ikramiye");
      const ad = String(map.get("ad") || "").trim();
      const soyad = String(map.get("soyad") || "").trim();
      return {
        id: line.id,
        index: line.index || 0,
        tckn: String(map.get("tckn") || "").replace(/\D/g, ""),
        name: [ad, soyad].filter(Boolean).join(" "),
        ucret,
        ikramiye,
        pek: ucret + ikramiye,
        days: lineAmount(map, "gun"),
        remoteDays: lineAmount(map, "ucg"),
        missingDays: lineAmount(map, "eksik_gun"),
        hireDate: String(map.get("giris_gunu") || ""),
        exitDate: String(map.get("cikis_gunu") || ""),
        exitCode: String(map.get("isten_cikis_nedeni") || ""),
        missingCode: String(map.get("eksik_gun_nedeni") || ""),
        occupation: String(map.get("meslek_kodu") || ""),
      };
    })
    .filter((row) => row.tckn || row.name || row.pek);
}

export function hizmetTotals(rows = []) {
  return rows.reduce(
    (acc, row) => ({
      kisi: acc.kisi + (row.tckn ? 1 : 0),
      gun: acc.gun + num(row.days),
      pek: acc.pek + num(row.pek),
    }),
    { kisi: 0, gun: 0, pek: 0 }
  );
}

// ---- MUHSGK employee rows (for the cross checks) ---------------------------
const normKey = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");

const MUHSGK_KEYS = {
  tckn: ["tckn", "tc", "tckimlik", "tcno", "sguvenlikno"],
  name: ["name", "adsoyad", "adisoyadi", "adi", "soyadi"],
  days: ["gun", "primgun", "primgunu", "gunsayisi", "days"],
  pek: ["pek", "primeesas", "primeesaskazanc", "kazanc", "matrah", "brut"],
};

function readLine(line, keys) {
  const values = line?.values || [];
  const hit = values.find((item) => {
    const code = normKey(item.code);
    return keys.some((key) => code === normKey(key) || code.includes(normKey(key)));
  });
  const byLabel = hit ? null : values.find((item) => keys.some((key) => normKey(item.label).includes(normKey(key))));
  return hit ? hit.value : byLabel ? byLabel.value : null;
}

export function muhsgkRows(lines = []) {
  return (lines || [])
    .filter((line) => line.line_type === "employee")
    .map((line) => {
      const rawDays = readLine(line, MUHSGK_KEYS.days);
      const rawPek = readLine(line, MUHSGK_KEYS.pek);
      return {
        tckn: String(readLine(line, MUHSGK_KEYS.tckn) || "").replace(/\D/g, ""),
        name: String(readLine(line, MUHSGK_KEYS.name) || "").trim(),
        days: rawDays === null ? 0 : parseNumber(rawDays),
        pek: rawPek === null ? 0 : parseNumber(rawPek),
      };
    })
    .filter((row) => row.tckn || row.name);
}

// ---- payroll allocation ----------------------------------------------------
// The employee share is a fixed percentage of PEK; the employer share is what is
// left of the accrual, spread by each employee's share of PEK, so the sum of the
// rows equals the TAHAKKUK exactly.
export function allocatePayroll(rows = [], totals = null, employeeRate = 15) {
  const totalPek = rows.reduce((acc, row) => acc + num(row.pek), 0);
  const totalPremium = totals ? num(totals.toplamPrim) + num(totals.issizlik) : null;
  const employeeTotal = (totalPek * employeeRate) / 100;
  const employerTotal = totalPremium === null ? null : totalPremium - employeeTotal;
  const incentiveTotal = totals ? num(totals.indirim) : 0;

  return rows.map((row) => {
    const share = totalPek > 0 ? num(row.pek) / totalPek : 0;
    const employeeShare = (num(row.pek) * employeeRate) / 100;
    const employerShare = employerTotal === null ? 0 : employerTotal * share;
    const incentive = incentiveTotal * share;
    const totalCost = num(row.pek) + employerShare - incentive;
    return {
      ...row,
      employeeShare,
      employerShare,
      incentive,
      totalCost,
      // The service list carries no tax withholding: only the SGK side is known.
      incomeTax: null,
      stamp: null,
      net: null,
      costPerDay: num(row.days) > 0 ? totalCost / num(row.days) : null,
    };
  });
}

// Minimum daily wage from TaxSetting: the monthly gross / 30 unless a daily key exists.
export function minimumDailyWage(settings = {}) {
  const daily = settings?.min_wage_daily?.value;
  if (num(daily) > 0) return num(daily);
  const monthly = settings?.min_wage_monthly_gross?.value ?? settings?.minimum_wage?.value;
  return num(monthly) > 0 ? num(monthly) / 30 : null;
}