// Report "Aylık beyanname raporu → SGK": the month's insured service list
// (SGK_HIZMET) and premium accrual slip (SGK_TAHAKKUK) summed across every
// workplace, document kind and law of the month, the split calculated from the
// period's SgkRate, and the reconciliation with the MUHSGK. Nothing here calls
// AI: every figure is a box or a row of an approved document.
import { fval, num } from "./reportFields";
import { sgkRateFor } from "./reportContext";
import { hizmetRows, hizmetTotals, muhsgkRows, sgkSign, tahakkukTotals } from "./sgk";

const MONTHS = Array.from({ length: 12 }, (_, index) => ({ key: index + 1, label: index + 1 }));
const TOLERANCE = 1;

const near = (a, b) => a !== null && b !== null && Math.abs(num(a) - num(b)) <= TOLERANCE;

const sumOf = (rows, pick) => rows.reduce((sum, row) => sum + num(pick(row)), 0);

// One month of one company: everything the two SGK documents say, ASIL + EK - İPTAL.
function aggregateMonth({ docs, fieldsByDoc, linesByDoc, sgkRates, taxSettings, year, month, workplace }) {
  const inMonth = docs.filter(
    (doc) =>
      Number(doc.period_year) === Number(year) &&
      Number(doc.period_month) === Number(month) &&
      (!workplace || workplace === "all" || doc.workplace === workplace)
  );
  const hizmetDocs = inMonth.filter((doc) => doc.doc_type === "SGK_HIZMET");
  const tahakkukDocs = inMonth.filter((doc) => doc.doc_type === "SGK_TAHAKKUK");
  const muhsgkDocs = inMonth.filter((doc) => doc.doc_type === "MUHSGK");

  // ---- insured service list
  let hizmet = null;
  if (hizmetDocs.length) {
    const sum = { kisi: 0, gun: 0, pek: 0, hired: 0, exited: 0, missingDays: 0 };
    const rows = [];
    hizmetDocs.forEach((doc) => {
      const sign = sgkSign(doc);
      const docRows = hizmetRows(linesByDoc?.get(doc.id) || []);
      const totals = hizmetTotals(docRows);
      sum.kisi += sign * totals.kisi;
      sum.gun += sign * totals.gun;
      sum.pek += sign * totals.pek;
      sum.hired += sign * docRows.filter((row) => row.hireDate).length;
      sum.exited += sign * docRows.filter((row) => row.exitDate).length;
      sum.missingDays += sign * docRows.filter((row) => num(row.missingDays) > 0).length;
      rows.push(...docRows);
    });
    hizmet = { ...sum, rows, docs: hizmetDocs };
  }

  // ---- premium accrual slip
  let tahakkuk = null;
  if (tahakkukDocs.length) {
    const sum = { kv: 0, myo: 0, gss: 0, issizlik: 0, totalPrim: 0, indirim: 0, netPrim: 0, odenecek: 0, kisi: 0, gun: 0, pek: 0 };
    const has = new Set();
    const byKanun = new Map();
    tahakkukDocs.forEach((doc) => {
      const sign = sgkSign(doc);
      const totals = tahakkukTotals(fieldsByDoc?.get(doc.id) || []);
      const linePrim = (key) => totals.lines.find((item) => item.key === key)?.prim ?? null;
      const add = (key, value) => {
        if (value === null || value === undefined) return;
        sum[key] += sign * num(value);
        has.add(key);
      };
      add("kv", linePrim("KV"));
      add("myo", linePrim("MYO"));
      add("gss", linePrim("GSS"));
      add("issizlik", linePrim("ISSIZLIK"));
      add("totalPrim", totals.toplamPrim);
      add("indirim", totals.indirim);
      add("netPrim", totals.netPrim);
      add("odenecek", totals.odenecek);
      add("kisi", totals.kisi);
      add("gun", totals.gun);
      add("pek", totals.pek);

      const kanun = String(doc.kanun || "").trim();
      if (kanun && totals.indirim !== null && totals.indirim !== undefined) {
        byKanun.set(kanun, (byKanun.get(kanun) || 0) + sign * num(totals.indirim));
      }
    });
    const pick = (key) => (has.has(key) ? sum[key] : null);
    tahakkuk = {
      kv: pick("kv"),
      myo: pick("myo"),
      gss: pick("gss"),
      issizlik: pick("issizlik"),
      totalPrim: pick("totalPrim"),
      indirim: pick("indirim"),
      netPrim: pick("netPrim"),
      odenecek: pick("odenecek"),
      kisi: pick("kisi"),
      gun: pick("gun"),
      pek: pick("pek"),
      byKanun: [...byKanun.entries()].map(([kanun, value]) => ({ kanun, value })),
      docs: tahakkukDocs,
    };
  }

  // ---- the MUHSGK of the same month, for the reconciliation
  let muhsgk = null;
  if (muhsgkDocs.length) {
    const rows = muhsgkDocs.flatMap((doc) => muhsgkRows(linesByDoc?.get(doc.id) || []));
    let sgk = 0;
    let anySgk = false;
    muhsgkDocs.forEach((doc) => {
      const map = fieldsByDoc?.get(doc.id);
      const parts = ["641", "644", "642"].map((code) => fval(map, code));
      if (parts.some((value) => value !== null)) {
        sgk += (parts[0] || 0) + (parts[1] || 0) - (parts[2] || 0);
        anySgk = true;
      }
    });
    muhsgk = {
      kisi: rows.length,
      gun: sumOf(rows, (row) => row.days),
      pek: sumOf(rows, (row) => row.pek),
      sgk: anySgk ? sgk : null,
      rows,
      docs: muhsgkDocs,
    };
  }

  // ---- the split, from the rates in force in the period
  const sgk = sgkRateFor(sgkRates, taxSettings, year, month);
  const employeeRate = num(sgk.employee) + num(sgk.employeeUnemployment) || 15;
  const pek = tahakkuk?.pek ?? hizmet?.pek ?? null;
  const employeeShare = pek === null ? null : (num(pek) * employeeRate) / 100;
  const employerShare = tahakkuk?.odenecek !== null && tahakkuk?.odenecek !== undefined && employeeShare !== null
    ? num(tahakkuk.odenecek) - employeeShare
    : null;

  // ---- reconciliation H01 / H05 / H06
  const h01 =
    hizmet && tahakkuk && tahakkuk.kisi !== null && tahakkuk.gun !== null && tahakkuk.pek !== null
      ? near(hizmet.kisi, tahakkuk.kisi) && near(hizmet.gun, tahakkuk.gun) && near(hizmet.pek, tahakkuk.pek)
      : null;

  let h05 = null;
  if (hizmet && muhsgk && muhsgk.rows.length) {
    const totalsMatch =
      near(hizmet.kisi, muhsgk.kisi) && near(hizmet.gun, muhsgk.gun) && near(hizmet.pek, muhsgk.pek);
    const hizmetTckn = new Set(hizmet.rows.map((row) => row.tckn).filter(Boolean));
    const muhsgkTckn = new Set(muhsgk.rows.map((row) => row.tckn).filter(Boolean));
    const samePeople =
      hizmetTckn.size && muhsgkTckn.size
        ? [...hizmetTckn].every((tckn) => muhsgkTckn.has(tckn)) &&
          [...muhsgkTckn].every((tckn) => hizmetTckn.has(tckn))
        : true;
    h05 = totalsMatch && samePeople;
  }

  const h06 =
    tahakkuk && muhsgk && tahakkuk.odenecek !== null && muhsgk.sgk !== null
      ? near(tahakkuk.odenecek, muhsgk.sgk)
      : null;

  // ---- missing document of the month
  const missing = [];
  if (muhsgkDocs.length) {
    if (!hizmetDocs.length) missing.push("SGK_HIZMET");
    if (!tahakkukDocs.length) missing.push("SGK_TAHAKKUK");
  } else if (hizmetDocs.length || tahakkukDocs.length) {
    missing.push("MUHSGK");
  }

  return { month, hizmet, tahakkuk, muhsgk, employeeRate, employeeShare, employerShare, h01, h05, h06, missing };
}

export function buildSgkReport({
  docs = [],
  fieldsByDoc,
  linesByDoc,
  sgkRates = [],
  taxSettings = {},
  year,
  workplace = "all",
  companyId,
  findings = [],
}) {
  const slots = MONTHS.map((column) =>
    aggregateMonth({ docs, fieldsByDoc, linesByDoc, sgkRates, taxSettings, year, month: column.key, workplace })
  );

  const findingOf = (rule, month) =>
    findings.find(
      (item) =>
        item.rule_code === rule &&
        Number(item.period_year) === Number(year) &&
        Number(item.period_month) === Number(month) &&
        (!companyId || item.company === companyId)
    ) || null;

  const hizmetDoc = (slot) => slot.hizmet?.docs[0]?.id || null;
  const tahakkukDoc = (slot) => slot.tahakkuk?.docs[0]?.id || null;
  const muhsgkDoc = (slot) => slot.muhsgk?.docs[0]?.id || null;

  const cell = (value, docId) => ({ value: value ?? null, docId: docId || null });

  // ruleCode is the audit code stored on the finding; rowKey is the slot flag.
  const statusRow = (ruleCode, rowKey) => ({
    key: rowKey,
    group: "recon",
    kind: "status",
    cells: slots.map((slot) => {
      const finding = findingOf(ruleCode, slot.month);
      return {
        status: slot[rowKey],
        findingDocId: finding?.document || null,
        docId: slot.tahakkuk?.docs[0]?.id || slot.hizmet?.docs[0]?.id || null,
      };
    }),
  });

  const rows = [
    { key: "sgkEmpCount", group: "hizmet", kind: "count", cells: slots.map((slot) => cell(slot.hizmet?.kisi, hizmetDoc(slot))) },
    { key: "sgkDays", group: "hizmet", kind: "count", cells: slots.map((slot) => cell(slot.hizmet?.gun, hizmetDoc(slot))) },
    { key: "sgkPek", group: "hizmet", kind: "money", cells: slots.map((slot) => cell(slot.hizmet?.pek, hizmetDoc(slot))) },
    { key: "sgkHired", group: "hizmet", kind: "count", cells: slots.map((slot) => cell(slot.hizmet?.hired, hizmetDoc(slot))) },
    { key: "sgkExited", group: "hizmet", kind: "count", cells: slots.map((slot) => cell(slot.hizmet?.exited, hizmetDoc(slot))) },
    {
      key: "sgkMissingDays",
      group: "hizmet",
      kind: "count",
      cells: slots.map((slot) => cell(slot.hizmet?.missingDays, hizmetDoc(slot))),
    },
    { key: "sgkKv", group: "tahakkuk", kind: "money", cells: slots.map((slot) => cell(slot.tahakkuk?.kv, tahakkukDoc(slot))) },
    { key: "sgkMyo", group: "tahakkuk", kind: "money", cells: slots.map((slot) => cell(slot.tahakkuk?.myo, tahakkukDoc(slot))) },
    { key: "sgkGss", group: "tahakkuk", kind: "money", cells: slots.map((slot) => cell(slot.tahakkuk?.gss, tahakkukDoc(slot))) },
    {
      key: "sgkIssizlik",
      group: "tahakkuk",
      kind: "money",
      cells: slots.map((slot) => cell(slot.tahakkuk?.issizlik, tahakkukDoc(slot))),
    },
    {
      key: "sgkTotalPrim",
      group: "tahakkuk",
      kind: "money",
      strong: true,
      cells: slots.map((slot) => cell(slot.tahakkuk?.totalPrim, tahakkukDoc(slot))),
    },
    {
      key: "sgkIndirim",
      group: "tahakkuk",
      kind: "money",
      cells: slots.map((slot) => ({
        ...cell(slot.tahakkuk?.indirim, tahakkukDoc(slot)),
        detail: (slot.tahakkuk?.byKanun || []).map((entry) => ({ kanun: entry.kanun, value: entry.value })),
      })),
    },
    { key: "sgkNetPrim", group: "tahakkuk", kind: "money", cells: slots.map((slot) => cell(slot.tahakkuk?.netPrim, tahakkukDoc(slot))) },
    {
      key: "sgkOdenecek",
      group: "tahakkuk",
      kind: "money",
      strong: true,
      cells: slots.map((slot) => cell(slot.tahakkuk?.odenecek, tahakkukDoc(slot))),
    },
    {
      key: "sgkEmployeeCalc",
      group: "calc",
      kind: "money",
      cells: slots.map((slot) => cell(slot.employeeShare, hizmetDoc(slot) || tahakkukDoc(slot))),
    },
    {
      key: "sgkEmployerCalc",
      group: "calc",
      kind: "money",
      cells: slots.map((slot) => cell(slot.employerShare, tahakkukDoc(slot))),
    },
    statusRow("H01", "h01"),
    statusRow("H05", "h05"),
    statusRow("H06", "h06"),
    {
      key: "sgkMissingDocs",
      group: "recon",
      kind: "docs",
      cells: slots.map((slot) => ({
        missing: slot.missing,
        docId: muhsgkDoc(slot) || tahakkukDoc(slot) || hizmetDoc(slot),
      })),
    },
  ];

  return { columns: MONTHS, rows, slots };
}