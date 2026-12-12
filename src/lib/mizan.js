// Mizan (Tek Düzen Hesap Planı trial balance) analysis: account levels, monthly
// movements, integrity, ters bakiye, reconciliation with declarations, ratios and
// risk flags. Every number here is deterministic code; the AI only copied the table.
import { parseNumber } from "./format";
import { fval, kdv1Values, kdv2Values, muhsgkValues, kurumlarValues } from "./reportFields";
import { sgkSign, tahakkukTotals } from "./sgk";

const n = (value) => {
  const x = Number(value);
  return Number.isFinite(x) ? x : 0;
};

const near = (a, b, tolerance = 0.01) => Math.abs(n(a) - n(b)) <= tolerance;

const valueOf = (line, code) => (line?.values || []).find((item) => item.code === code)?.value ?? "";

// Printed amounts are stored as Turkish text ("1.234,56"); a blank cell stays null.
const amountOf = (line, code) => {
  const raw = String(valueOf(line, code) || "").trim();
  if (!raw) return { value: null, printed: false };
  return { value: parseNumber(raw), printed: true };
};

export const MIZAN_MAIN_LENGTH = 3;

// Every printed account row of a mizan document.
export function mizanRowsFromLines(lines = []) {
  return (lines || [])
    .filter((line) => line.line_type !== "employee" && line.line_type !== "total")
    .map((line) => {
      const code = String(valueOf(line, "hesap_kodu") || "").replace(/\s+/g, "");
      const borc = amountOf(line, "borc");
      const alacak = amountOf(line, "alacak");
      const borcBakiye = amountOf(line, "borc_bakiye");
      const alacakBakiye = amountOf(line, "alacak_bakiye");
      const balance =
        borcBakiye.printed || alacakBakiye.printed
          ? n(borcBakiye.value) - n(alacakBakiye.value)
          : n(borc.value) - n(alacak.value);
      return {
        id: line.id,
        index: line.index,
        code,
        name: String(valueOf(line, "hesap_adi") || "").trim(),
        borc: n(borc.value),
        alacak: n(alacak.value),
        borcBakiye: n(borcBakiye.value),
        alacakBakiye: n(alacakBakiye.value),
        hasBalanceColumns: borcBakiye.printed || alacakBakiye.printed,
        balance,
      };
    })
    .filter((row) => row.code);
}

const emptyAccount = (code) => ({
  code,
  name: "",
  borc: 0,
  alacak: 0,
  balance: 0,
  explicit: false,
  subs: [],
});

// Only 3 digit main accounts are analysed. A printed 3 digit row is authoritative;
// when the file has none, the sub-accounts are summed into their main account.
export function buildMizan(lines = []) {
  const rows = mizanRowsFromLines(lines);
  const mains = new Map();
  const subs = [];

  rows.forEach((row) => {
    const mainCode = row.code.slice(0, MIZAN_MAIN_LENGTH);
    if (!/^\d{3}$/.test(mainCode)) return;
    if (row.code.length === MIZAN_MAIN_LENGTH) {
      const entry = mains.get(mainCode) || emptyAccount(mainCode);
      entry.name = row.name || entry.name;
      entry.borc = row.borc;
      entry.alacak = row.alacak;
      entry.balance = row.balance;
      entry.explicit = true;
      mains.set(mainCode, entry);
    } else {
      subs.push({ ...row, main: mainCode });
    }
  });

  subs.forEach((sub) => {
    const entry = mains.get(sub.main) || emptyAccount(sub.main);
    if (!entry.name && sub.name) entry.name = sub.name;
    entry.subs.push(sub);
    if (!entry.explicit) {
      entry.borc += sub.borc;
      entry.alacak += sub.alacak;
      entry.balance += sub.balance;
    }
    mains.set(sub.main, entry);
  });

  const accounts = [...mains.values()].sort((a, b) => a.code.localeCompare(b.code));
  const totals = rows.reduce(
    (acc, row) => ({
      borc: acc.borc + row.borc,
      alacak: acc.alacak + row.alacak,
      borcBakiye: acc.borcBakiye + row.borcBakiye,
      alacakBakiye: acc.alacakBakiye + row.alacakBakiye,
      balance: acc.balance + row.balance,
    }),
    { borc: 0, alacak: 0, borcBakiye: 0, alacakBakiye: 0, balance: 0 }
  );

  return { rows, subs, accounts, totals, byCode: new Map(accounts.map((item) => [item.code, item])) };
}

export const balanceOf = (mizan, code) => n(mizan?.byCode?.get(String(code))?.balance);

// Sum of the balances of every main account under a code prefix ("1", "15", "62").
export const prefixBalance = (mizan, prefix) =>
  (mizan?.accounts || [])
    .filter((account) => account.code.startsWith(String(prefix)))
    .reduce((sum, account) => sum + account.balance, 0);

export const rangeBalance = (mizan, from, to) =>
  (mizan?.accounts || [])
    .filter((account) => {
      const code = Number(account.code);
      return code >= from && code <= to;
    })
    .reduce((sum, account) => sum + account.balance, 0);

const codesBalance = (mizan, codes = []) => codes.reduce((sum, code) => sum + balanceOf(mizan, code), 0);

// Income and expense accounts carry their amount on the opposite side: a credit
// balance is a positive revenue, a debit balance a positive expense.
export const NET_SALES_CODES = ["600", "601", "602", "610", "611", "612"];
export const netSalesOf = (mizan) => -codesBalance(mizan, NET_SALES_CODES);
export const periodProfitOf = (mizan) => -rangeBalance(mizan, 600, 689);
export const costOfSalesOf = (mizan) => rangeBalance(mizan, 620, 629);
export const operatingExpenseOf = (mizan) => rangeBalance(mizan, 630, 639);

// Movement of the month: cumulative(month) - cumulative(previous month). A mizan
// already printed for a single month is its own movement.
export function mizanMovement(current, previous, basis = "cumulative") {
  const map = new Map();
  if (!current) return map;
  const monthly = basis === "monthly" || !previous;
  current.accounts.forEach((account) => {
    const before = monthly ? 0 : n(previous?.byCode?.get(account.code)?.balance);
    map.set(account.code, account.balance - before);
  });
  return map;
}

const movementOf = (movement, code) => n(movement?.get(String(code)));

const movementRange = (movement, from, to) => {
  let total = 0;
  (movement ? [...movement.keys()] : []).forEach((code) => {
    const value = Number(code);
    if (value >= from && value <= to) total += n(movement.get(code));
  });
  return total;
};

const movementCodes = (movement, codes = []) => codes.reduce((sum, code) => sum + movementOf(movement, code), 0);

// ---- A) Integrity -------------------------------------------------------

export function mizanIntegrity(mizan, tolerance = 0.01) {
  const findings = [];
  if (!mizan || !mizan.rows.length) return findings;
  const t = mizan.totals;

  if (!near(t.borc, t.alacak, tolerance)) {
    findings.push({
      code: "M01",
      severity: "error",
      title_tr: "Mizan dengesi (borç ≠ alacak)",
      message_tr: `Borç toplamı ${t.borc.toFixed(2)} ile alacak toplamı ${t.alacak.toFixed(2)} eşit değil (fark ${(t.borc - t.alacak).toFixed(2)}).`,
    });
  }

  if (!near(t.borcBakiye, t.alacakBakiye, tolerance)) {
    findings.push({
      code: "M02",
      severity: "error",
      title_tr: "Bakiye dengesi (borç bakiye ≠ alacak bakiye)",
      message_tr: `Borç bakiye ${t.borcBakiye.toFixed(2)}, alacak bakiye ${t.alacakBakiye.toFixed(2)} (fark ${(t.borcBakiye - t.alacakBakiye).toFixed(2)}).`,
    });
  }

  mizan.accounts.forEach((account) => {
    if (!account.explicit || !account.subs.length) return;
    const subBalance = account.subs.reduce((sum, sub) => sum + sub.balance, 0);
    if (!near(account.balance, subBalance, tolerance)) {
      findings.push({
        code: "M03",
        severity: "error",
        title_tr: `${account.code} ana hesabı alt hesapların toplamına eşit değil`,
        message_tr: `${account.code} bakiyesi ${account.balance.toFixed(2)}, alt hesapların toplamı ${subBalance.toFixed(2)} (fark ${(account.balance - subBalance).toFixed(2)}).`,
        account: account.code,
      });
    }
  });

  mizan.rows.forEach((row) => {
    if (!row.hasBalanceColumns) return;
    const printed = row.borcBakiye - row.alacakBakiye;
    const calculated = row.borc - row.alacak;
    if (!near(printed, calculated, tolerance)) {
      findings.push({
        code: "M04",
        severity: "error",
        title_tr: `${row.code} satırında bakiye borç − alacak ile uyuşmuyor`,
        message_tr: `Yazılı bakiye ${printed.toFixed(2)}, borç − alacak ${calculated.toFixed(2)} (fark ${(printed - calculated).toFixed(2)}).`,
        account: row.code,
      });
    }
  });

  return findings;
}

// ---- B) Abnormal balances (ters bakiye) ---------------------------------

const INCOME_PREFIX = ["600", "601", "602", "603", "604", "605", "606", "607", "608", "609", "640", "641", "642", "643", "644", "645", "646", "647", "648", "649", "670", "671", "672", "673", "674", "675", "676", "677", "678", "679"];
const EXPENSE_PREFIX = ["630", "631", "632", "633", "634", "635", "636", "637", "638", "639", "650", "651", "652", "653", "654", "655", "656", "657", "658", "659", "660", "661", "662", "663", "664", "665", "666", "667", "668", "669", "680", "681", "682", "683", "684", "685", "686", "687", "688", "689"];

export function abnormalBalances(mizan, rules = []) {
  const findings = [];
  (rules || [])
    .filter((rule) => rule.active !== false)
    .forEach((rule) => {
      const account = mizan?.byCode?.get(String(rule.account));
      if (!account || near(account.balance, 0, 0.01)) return;
      const side = account.balance > 0 ? "debit" : "credit";
      if (side === rule.expected_side) return;
      findings.push({
        code: `B${rule.account}`,
        severity: "warn",
        title_tr: `${rule.account} ${account.name || rule.label_tr || ""} ters bakiye`,
        message_tr: `${rule.account} hesabı ${side === "credit" ? "alacak" : "borç"} bakiyesi veriyor (${account.balance.toFixed(2)}). ${rule.note_tr || ""}`.trim(),
        account: rule.account,
      });
    });

  (mizan?.accounts || []).forEach((account) => {
    if (near(account.balance, 0, 0.01)) return;
    if (INCOME_PREFIX.includes(account.code) && account.balance > 0) {
      findings.push({
        code: `B${account.code}`,
        severity: "warn",
        title_tr: `${account.code} gelir hesabı borç bakiyesi`,
        message_tr: `${account.code} ${account.name} gelir hesabı borç bakiyesi veriyor (${account.balance.toFixed(2)}).`,
        account: account.code,
      });
    }
    if (EXPENSE_PREFIX.includes(account.code) && account.balance < 0) {
      findings.push({
        code: `B${account.code}`,
        severity: "warn",
        title_tr: `${account.code} gider hesabı alacak bakiyesi`,
        message_tr: `${account.code} ${account.name} gider hesabı alacak bakiyesi veriyor (${account.balance.toFixed(2)}).`,
        account: account.code,
      });
    }
  });

  return findings;
}

export const MIZAN_RULE_DEFAULTS = [
  { code: "B100", account: "100", label_tr: "Kasa", expected_side: "debit", note_tr: "Kasa alacak bakiyesi veremez." },
  { code: "B102", account: "102", label_tr: "Bankalar", expected_side: "debit", note_tr: "Banka alacak bakiyesi (kredili mevduat) kontrol edilmeli." },
  { code: "B153", account: "153", label_tr: "Ticari Mallar", expected_side: "debit", note_tr: "Stok alacak bakiyesi veremez." },
  { code: "B191", account: "191", label_tr: "İndirilecek KDV", expected_side: "debit", note_tr: "İndirilecek KDV alacak bakiyesi veremez." },
  { code: "B190", account: "190", label_tr: "Devreden KDV", expected_side: "debit", note_tr: "Devreden KDV alacak bakiyesi veremez." },
  { code: "B391", account: "391", label_tr: "Hesaplanan KDV", expected_side: "credit", note_tr: "Hesaplanan KDV borç bakiyesi veremez." },
  { code: "B360", account: "360", label_tr: "Ödenecek Vergi ve Fonlar", expected_side: "credit", note_tr: "Ödenecek vergiler borç bakiyesi veremez." },
  { code: "B361", account: "361", label_tr: "Ödenecek SGK Kesintileri", expected_side: "credit", note_tr: "Ödenecek SGK primleri borç bakiyesi veremez." },
  { code: "B257", account: "257", label_tr: "Birikmiş Amortismanlar", expected_side: "credit", note_tr: "Birikmiş amortisman borç bakiyesi veremez." },
  { code: "B268", account: "268", label_tr: "Birikmiş Amortismanlar (Diğer)", expected_side: "credit", note_tr: "Birikmiş amortisman borç bakiyesi veremez." },
  { code: "B500", account: "500", label_tr: "Sermaye", expected_side: "credit", note_tr: "Sermaye borç bakiyesi veremez." },
  { code: "B120", account: "120", label_tr: "Alıcılar", expected_side: "debit", note_tr: "Alıcılar alacak bakiyesi: avans veya hatalı kayıt olabilir." },
  { code: "B320", account: "320", label_tr: "Satıcılar", expected_side: "credit", note_tr: "Satıcılar borç bakiyesi: avans veya hatalı kayıt olabilir." },
];

// ---- C) Reconciliation with declarations --------------------------------

const statusOf = (mizanValue, declValue, tolerance) => {
  if (mizanValue === null || mizanValue === undefined) return null;
  if (declValue === null || declValue === undefined) return null;
  return Math.abs(n(mizanValue) - n(declValue)) <= n(tolerance) ? "ok" : "diff";
};

const clean = (value) => {
  if (value === null || value === undefined) return null;
  return n(value) === 0 ? 0 : value;
};

const rule = (code, title, mizanValue, declValue, tolerance, extra = {}) => {
  const status = statusOf(mizanValue, declValue, tolerance);
  return {
    code,
    title_tr: title,
    mizanValue: clean(mizanValue),
    declValue: clean(declValue),
    difference:
      mizanValue === null || mizanValue === undefined || declValue === null || declValue === undefined
        ? null
        : n(mizanValue) - n(declValue),
    status,
    ...extra,
  };
};

const docOf = (docs, docType, year, month) =>
  (docs || []).find(
    (doc) => doc.doc_type === docType && Number(doc.period_year) === Number(year) && Number(doc.period_month) === Number(month)
  ) || null;

// Salary expense rows: 72/73/74/75/76/77 accounts whose name mentions wages or
// employer SGK; when the chart names them differently, the whole personnel group.
function salaryExpenseMovement(mizan, movement) {
  const personnel = (mizan?.accounts || []).filter((account) => /^(72|73|74|75|76|77)/.test(account.code));
  if (!personnel.length) return { value: null, accounts: [] };
  const named = personnel.filter((account) => /ücret|ucret|maaş|maas|sgk|prim|işveren|isveren|personel/i.test(account.name));
  const used = named.length ? named : personnel;
  const value = used.reduce((sum, account) => sum + movementOf(movement, account.code), 0);
  return { value, accounts: used.map((account) => account.code) };
}

export function mizanRecon({
  mizan,
  previous,
  basis = "cumulative",
  docs = [],
  fieldsByDoc,
  payrollMonths = [],
  tolerance = 1,
  year,
  month,
  mizanDocId,
}) {
  if (!mizan) return [];
  const movement = mizanMovement(mizan, previous, basis);
  const fieldMapOf = (doc) => (doc ? fieldsByDoc?.get(doc.id) : null);

  const kdv1Doc = docOf(docs, "KDV1", year, month);
  const kdv1 = kdv1Doc ? kdv1Values(kdv1Doc, fieldMapOf(kdv1Doc)) : null;
  const kdv2Doc = docOf(docs, "KDV2", year, month);
  const kdv2 = kdv2Doc ? kdv2Values(kdv2Doc, fieldMapOf(kdv2Doc)) : null;
  const muhDoc = docOf(docs, "MUHSGK", year, month);
  const muh = muhDoc ? muhsgkValues(muhDoc, fieldMapOf(muhDoc)) : null;
  const payroll = payrollMonths?.[Number(month) - 1] || null;

  const sgkSlips = (docs || []).filter(
    (doc) => doc.doc_type === "SGK_TAHAKKUK" && Number(doc.period_year) === Number(year) && Number(doc.period_month) === Number(month)
  );
  const sgkPayable = sgkSlips.length
    ? sgkSlips.reduce((sum, doc) => {
        const totals = tahakkukTotals(fieldMapOf(doc) || []);
        return sum + sgkSign(doc) * n(totals.odenecek);
      }, 0)
    : null;

  const salary = salaryExpenseMovement(mizan, movement);
  const quarter = Math.ceil(Number(month) / 3);
  const geciciDoc = (docs || []).find(
    (doc) =>
      (doc.doc_type === "KURUM_GECICI" || doc.doc_type === "GELIR_GECICI") &&
      Number(doc.period_year) === Number(year) &&
      (Number(doc.period_quarter) === quarter || (!doc.period_quarter && Math.ceil(Number(doc.period_month) / 3) === quarter))
  );
  const geciciProfit = geciciDoc
    ? fval(fieldMapOf(geciciDoc), "KUR.P7.DONEM_KARI.CUR")
    : null;

  const kurumlarDoc = (docs || []).find(
    (doc) => (doc.doc_type === "KURUMLAR" || doc.doc_type === "GELIR") && Number(doc.period_year) === Number(year)
  );
  const kurumlar = kurumlarDoc ? kurumlarValues(kurumlarDoc, fieldMapOf(kurumlarDoc)) : null;

  // The KDV 1 of the year up to this month, for the cumulative sales comparison.
  const cumulativeSales = (docs || [])
    .filter(
      (doc) =>
        doc.doc_type === "KDV1" &&
        Number(doc.period_year) === Number(year) &&
        Number(doc.period_month) >= 1 &&
        Number(doc.period_month) <= Number(month)
    )
    .reduce((sum, doc) => {
      const values = kdv1Values(doc, fieldMapOf(doc));
      return sum + (values.matrah === null ? 0 : n(values.matrah));
    }, 0);

  const receipts = (docs || []).filter(
    (doc) => doc.doc_type === "MAKBUZ" && Number(doc.period_year) === Number(year)
  );
  const paidTaxes = receipts.length
    ? receipts.reduce((sum, doc) => sum + n(doc.total_amount ?? doc.net_amount), 0)
    : null;

  const rows = [
    rule(
      "R-KDV1",
      "391 Hesaplanan KDV (aylık alacak hareketi) = KDV 1 hesaplanan KDV",
      -movementOf(movement, "391"),
      kdv1 ? kdv1.calculated : null,
      tolerance,
      { mizanDocId, declDocIds: [kdv1Doc?.id].filter(Boolean) }
    ),
    rule(
      "R-KDV2",
      "191 İndirilecek KDV (aylık borç hareketi) = KDV 1 indirimler + KDV 2",
      movementOf(movement, "191"),
      kdv1 && kdv1.deductions !== null ? n(kdv1.deductions) + n(kdv2?.total) : null,
      tolerance,
      { mizanDocId, declDocIds: [kdv1Doc?.id, kdv2Doc?.id].filter(Boolean) }
    ),
    rule(
      "R-KDV3",
      "190 Devreden KDV bakiyesi = KDV 1 sonraki döneme devreden",
      balanceOf(mizan, "190"),
      kdv1 ? kdv1.carriedOut : null,
      tolerance,
      { mizanDocId, declDocIds: [kdv1Doc?.id].filter(Boolean) }
    ),
    rule(
      "R-KDV4",
      "600+601+602−610−611−612 (aylık) = KDV 1 matrah",
      -movementCodes(movement, NET_SALES_CODES),
      kdv1 ? kdv1.matrah : null,
      tolerance,
      { mizanDocId, declDocIds: [kdv1Doc?.id].filter(Boolean) }
    ),
    rule(
      "R-KDV5",
      "600+601+602−610−611−612 (kümülatif) = KDV 1 kümülatif matrah",
      netSalesOf(mizan),
      kdv1 ? cumulativeSales : null,
      tolerance,
      { mizanDocId, declDocIds: [kdv1Doc?.id].filter(Boolean) }
    ),
    rule(
      "R-MUH1",
      "360 Ödenecek Vergi ve Fonlar = MUHSGK terkin sonrası + damga + KDV 1 ödenecek",
      -balanceOf(mizan, "360"),
      muh ? n(muh.terkinAfter) + n(muh.stamp) + n(kdv1?.payableVat) : null,
      tolerance,
      { mizanDocId, declDocIds: [muhDoc?.id, kdv1Doc?.id].filter(Boolean) }
    ),
    rule(
      "R-SGK1",
      "361 Ödenecek SGK = SGK tahakkuk ödenecek net",
      -balanceOf(mizan, "361"),
      sgkPayable,
      tolerance,
      { mizanDocId, declDocIds: sgkSlips.map((doc) => doc.id) }
    ),
    rule(
      "R-SGK2",
      "Ücret / SGK işveren gider hesapları (aylık) = bordro maliyeti",
      salary.value,
      payroll?.hasLines ? n(payroll.totals.totalCost) : null,
      tolerance,
      { mizanDocId, declDocIds: [payroll?.docId].filter(Boolean), accounts: salary.accounts }
    ),
    rule(
      "R-SGK3",
      "335 Personele Borçlar = net ücretler",
      -balanceOf(mizan, "335"),
      payroll?.hasLines ? n(payroll.totals.net) : null,
      tolerance,
      { mizanDocId, declDocIds: [payroll?.docId].filter(Boolean) }
    ),
    rule(
      "R-GEC1",
      "6xx dönem kârı (çeyrek sonu) = geçici vergi ticari kârı",
      [3, 6, 9, 12].includes(Number(month)) ? -rangeBalance(mizan, 600, 689) : null,
      geciciProfit,
      tolerance,
      { mizanDocId, declDocIds: [geciciDoc?.id].filter(Boolean), severity: "warn" }
    ),
    rule(
      "R-GEC2",
      "193 Peşin Ödenen Vergiler = yıl içinde ödenen vergiler",
      balanceOf(mizan, "193"),
      paidTaxes,
      tolerance,
      { mizanDocId, declDocIds: receipts.map((doc) => doc.id) }
    ),
    rule(
      "R-KUR1",
      "600 Net satışlar (Aralık) = Kurumlar net satışlar",
      Number(month) === 12 ? netSalesOf(mizan) : null,
      kurumlar ? kurumlar.netSales : null,
      tolerance,
      { mizanDocId, declDocIds: [kurumlarDoc?.id].filter(Boolean) }
    ),
    rule(
      "R-KUR2",
      "6xx dönem kârı (Aralık) = Kurumlar dönem kârı",
      Number(month) === 12 ? -rangeBalance(mizan, 600, 689) : null,
      kurumlar ? kurumlar.accountingProfit : null,
      tolerance,
      { mizanDocId, declDocIds: [kurumlarDoc?.id].filter(Boolean) }
    ),
  ];

  return rows;
}

// ---- D) Ratios ----------------------------------------------------------

// A plain ratio (1xx / 3xx) is a multiple; a margin is a percentage.
const ratio = (part, whole) => {
  if (part === null || part === undefined || !whole) return null;
  return n(part) / n(whole);
};

const percent = (part, whole) => {
  const value = ratio(part, whole);
  return value === null ? null : value * 100;
};

const flip = (value) => (n(value) === 0 ? 0 : -n(value));

export function mizanRatios(mizan) {
  if (!mizan) return {};
  const assets = prefixBalance(mizan, "1") + prefixBalance(mizan, "2");
  const currentAssets = prefixBalance(mizan, "1");
  const shortLiab = -prefixBalance(mizan, "3");
  const longLiab = -prefixBalance(mizan, "4");
  const equity = -prefixBalance(mizan, "5");
  const sales = netSalesOf(mizan);
  const cogs = costOfSalesOf(mizan);
  const opex = operatingExpenseOf(mizan);
  return {
    currentRatio: ratio(currentAssets, shortLiab),
    liquidity: ratio(currentAssets - prefixBalance(mizan, "15"), shortLiab),
    debtEquity: ratio(shortLiab + longLiab, equity),
    grossMargin: percent(sales - cogs, sales),
    opexRatio: percent(opex, sales),
    cashAssets: percent(balanceOf(mizan, "100"), assets),
    partnerDebtEquity: ratio(flip(balanceOf(mizan, "331")), equity),
    advancesSales: percent(flip(balanceOf(mizan, "340")), sales),
    assets,
    currentAssets,
    shortLiab,
    longLiab,
    equity,
    sales,
    profit: periodProfitOf(mizan),
  };
}

export const RATIO_KEYS = [
  "currentRatio",
  "liquidity",
  "debtEquity",
  "grossMargin",
  "opexRatio",
  "cashAssets",
  "partnerDebtEquity",
  "advancesSales",
];

// ---- E) Risk flags ------------------------------------------------------

export function mizanRiskFlags({ mizan, previousMonths = [], settings = {}, prevYearMizan = null }) {
  const flags = [];
  if (!mizan) return flags;
  const assets = prefixBalance(mizan, "1") + prefixBalance(mizan, "2");
  const equity = -prefixBalance(mizan, "5");
  const sales = netSalesOf(mizan);
  const cash = balanceOf(mizan, "100");
  const cashPct = n(settings.mizan_kasa_aktif_pct) || 5;
  const prepaidPct = n(settings.mizan_gider_pesin_pct) || 20;
  const partnerFactor = n(settings.mizan_ortak_borc_carpan) || 3;
  const advancesPct = n(settings.mizan_avans_aktif_pct) || 5;

  const cashRatio = assets ? (cash / assets) * 100 : null;
  const growing = (() => {
    const values = [...previousMonths, mizan]
      .map((item) => (item ? balanceOf(item, "100") : null))
      .filter((value) => value !== null);
    if (values.length < 3) return false;
    const last = values.slice(-3);
    return last[0] < last[1] && last[1] < last[2];
  })();

  if ((cashRatio !== null && cashRatio > cashPct) || growing) {
    flags.push({
      code: "F-KASA",
      severity: "warn",
      title_tr: "Kasa bakiyesi yüksek / büyüyor — adat ve örtülü kazanç riski",
      message_tr: `100 Kasa ${cash.toFixed(2)} TL, aktifin ${cashRatio === null ? "—" : cashRatio.toFixed(1)}%'i (eşik ${cashPct}%).${growing ? " Son üç aydır artıyor." : ""}`,
      value: cash,
    });
  }

  const partnerReceivable = balanceOf(mizan, "131");
  if (partnerReceivable > 0.01) {
    flags.push({
      code: "F-131",
      severity: "warn",
      title_tr: "Ortaklardan alacaklar var — adat faizi hesaplanmalı",
      message_tr: `131 Ortaklardan Alacaklar ${partnerReceivable.toFixed(2)} TL.`,
      value: partnerReceivable,
    });
  }

  const partnerDebt = -balanceOf(mizan, "331");
  if (partnerDebt > 0.01 && partnerDebt > partnerFactor * equity) {
    flags.push({
      code: "F-331",
      severity: "warn",
      title_tr: "Ortaklara borçlar özkaynağın katları — örtülü sermaye kontrolü",
      message_tr: `331 Ortaklara Borçlar ${partnerDebt.toFixed(2)} TL, özkaynak ${equity.toFixed(2)} TL (eşik ${partnerFactor}×).`,
      value: partnerDebt,
    });
  }

  const advances = -balanceOf(mizan, "340");
  if (advances > 0.01 && assets && (advances / assets) * 100 > advancesPct) {
    flags.push({
      code: "F-340",
      severity: "warn",
      title_tr: "Alınan sipariş avansları yüksek — fatura zamanlaması / KDV kontrolü",
      message_tr: `340 Alınan Sipariş Avansları ${advances.toFixed(2)} TL (aktifin ${((advances / assets) * 100).toFixed(1)}%'i).`,
      value: advances,
    });
  }

  const prepaid = balanceOf(mizan, "180") + balanceOf(mizan, "280");
  if (prepaid > 0.01 && assets && (prepaid / assets) * 100 > prepaidPct) {
    flags.push({
      code: "F-180280",
      severity: "warn",
      title_tr: "Gelecek aylara/yıllara ait giderler yüksek",
      message_tr: `180+280 ${prepaid.toFixed(2)} TL, aktifin ${((prepaid / assets) * 100).toFixed(1)}%'i (eşik ${prepaidPct}%).`,
      value: prepaid,
    });
  }

  const stock = balanceOf(mizan, "153");
  const hasCost = rangeBalance(mizan, 620, 629) !== 0;
  if (stock > 0.01 && !hasCost) {
    flags.push({
      code: "F-153",
      severity: "warn",
      title_tr: "Stok var, satılan malın maliyeti yok — stok kontrolü",
      message_tr: `153 Ticari Mallar ${stock.toFixed(2)} TL, 62x satılan malın maliyeti 0.`,
      value: stock,
    });
  }

  const advancesGiven = balanceOf(mizan, "159");
  if (advancesGiven > 0.01) {
    flags.push({
      code: "F-159",
      severity: "info",
      title_tr: "Verilen sipariş avansları var",
      message_tr: `159 Verilen Sipariş Avansları ${advancesGiven.toFixed(2)} TL${sales ? ` (net satışların ${((advancesGiven / sales) * 100).toFixed(1)}%'i)` : ""}.`,
      value: advancesGiven,
    });
  }

  const kkeg = balanceOf(mizan, "689");
  const previousKkeg = prevYearMizan ? balanceOf(prevYearMizan, "689") : 0;
  if (kkeg > 0.01 && previousKkeg > 0.01 && kkeg > previousKkeg * 1.5) {
    flags.push({
      code: "F-689",
      severity: "warn",
      title_tr: "KKEG geçen yıla göre belirgin yüksek",
      message_tr: `689 ${kkeg.toFixed(2)} TL, geçen yıl aynı dönem ${previousKkeg.toFixed(2)} TL.`,
      value: kkeg,
    });
  }

  return flags;
}

// ---- Year helpers -------------------------------------------------------

export const MIZAN_MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

// The approved mizan of every month of a year, keyed by month.
export function mizansByMonth(docs = [], linesByDoc) {
  const map = new Map();
  (docs || []).forEach((doc) => {
    const month = Number(doc.period_month);
    if (!month || month < 1 || month > 12) return;
    map.set(month, { doc, mizan: buildMizan(linesByDoc?.get(doc.id) || []) });
  });
  return map;
}