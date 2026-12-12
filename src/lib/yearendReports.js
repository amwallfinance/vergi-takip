// Year-end reconciliation and withholding counterparties.
import { matchReceipt } from "./lateFilings";
import { docAmount, fval, num } from "./reportFields";
import { muhsgkValues } from "./reportFields";

const HEADS = [
  { key: "KDV1", labelKey: "rep.r1" },
  { key: "KDV2", labelKey: "rep.r1" },
  { key: "MUHSGK", labelKey: "rep.r1" },
  { key: "DAMGA", labelKey: "rep.r1" },
];

// Declared vs paid per tax head, within the configured tolerance.
export function buildReconcile({ docs = [], fieldsByDoc, receipts = [], year, tolerancePct = 2 }) {
  return HEADS.map((head) => {
    const declarations = docs.filter(
      (doc) => doc.doc_type === head.key && Number(doc.period_year) === Number(year)
    );
    if (!declarations.length) {
      return { key: head.key, declared: null, paid: null, difference: null, pct: null, ok: true, missing: true, docId: null };
    }
    let declared = 0;
    let paid = 0;
    declarations.forEach((doc) => {
      declared += docAmount(doc);
      const receipt = matchReceipt(receipts, doc);
      if (receipt) paid += num(receipt.total_amount);
    });
    const difference = paid - declared;
    const pct = declared ? (difference / declared) * 100 : null;
    return {
      key: head.key,
      declared,
      paid,
      difference,
      pct,
      ok: pct === null || Math.abs(pct) <= num(tolerancePct),
      missing: false,
      docId: declarations[0]?.id || null,
      count: declarations.length,
    };
  });
}

// Counterparties of the withholding declaration: one row per payer/payee read
// from the row lines of the MUHSGK documents.
const CP_KEYS = ["counterparty", "unvan", "name", "ad_soyad", "mukellef", "satici", "kisi"];
const TYPE_KEYS = ["type", "odeme_turu", "tur", "kod"];
const AMOUNT_KEYS = ["amount", "tutar", "stopaj", "vergi", "matrah"];

const norm = (text) => String(text || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const pick = (values = [], keys) => {
  const hit = values.find((item) => keys.some((key) => norm(item.code).includes(norm(key))));
  if (hit) return hit.value;
  const byLabel = values.find((item) => keys.some((key) => norm(item.label).includes(norm(key))));
  return byLabel ? byLabel.value : null;
};

export function buildWithholdingParties({ docs = [], linesByDoc, year }) {
  const map = new Map();
  docs
    .filter((doc) => doc.doc_type === "MUHSGK" && Number(doc.period_year) === Number(year))
    .forEach((doc) => {
      (linesByDoc?.get(doc.id) || [])
        .filter((line) => line.line_type !== "employee")
        .forEach((line) => {
          const name = pick(line.values, CP_KEYS);
          if (!name) return;
          const type = pick(line.values, TYPE_KEYS) || "—";
          const amount = num(pick(line.values, AMOUNT_KEYS));
          if (!amount) return;
          const key = `${norm(name)}|${norm(type)}`;
          const entry = map.get(key) || { key, name, type, amount: 0, months: new Set(), docId: doc.id };
          entry.amount += amount;
          entry.months.add(Number(doc.period_month));
          entry.docId = doc.id;
          map.set(key, entry);
        });
    });
  return [...map.values()]
    .map((row) => ({ ...row, months: row.months.size }))
    .sort((a, b) => b.amount - a.amount);
}

export { fval, muhsgkValues };