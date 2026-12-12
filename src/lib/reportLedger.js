// Ledger-driven report data: declared amounts taken from the documents on file
// and the actual charged / paid liabilities, month by month.

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// Declaration types, in the order they are reported.
export const DECLARATION_ORDER = [
  "kdv1_declaration",
  "kdv2_declaration",
  "muhtasar_declaration",
  "damga_declaration",
  "sgk_declaration",
  "gecici_vergi_declaration",
  "kurumlar_declaration",
  "kv_artirim_declaration",
  "kdv_artirim_declaration",
  "stok_beyan_declaration",
  "gekap_declaration",
];

// Payable amount of a declaration: total first, then VAT, then the tax base.
export function declarationAmount(doc) {
  return num(doc.total_amount) || num(doc.kdv_amount) || num(doc.net_amount);
}

export function declarationMonthlyRows({ documents = [], year } = {}) {
  const declarations = documents.filter((d) => DECLARATION_ORDER.includes(d.doc_type));
  const present = DECLARATION_ORDER.filter((type) => declarations.some((d) => d.doc_type === type));
  const types = present.length ? present : DECLARATION_ORDER.slice(0, 4);

  const rows = Array.from({ length: 12 }, (_, index) => {
    const row = { month: index + 1, count: 0, total: 0 };
    types.forEach((type) => {
      row[type] = 0;
    });
    return row;
  });

  declarations.forEach((doc) => {
    const month = Math.floor(num(doc.period_month));
    if (month < 1 || month > 12) return;
    if (doc.period_year && num(doc.period_year) !== num(year)) return;
    const row = rows[month - 1];
    const amount = declarationAmount(doc);
    row.count += 1;
    row.total += amount;
    if (row[doc.doc_type] !== undefined) row[doc.doc_type] += amount;
  });

  return { types, rows };
}

export function declarationTotals(rows = [], types = []) {
  const totals = { count: 0, total: 0 };
  types.forEach((type) => {
    totals[type] = 0;
  });
  rows.forEach((row) => {
    totals.count += num(row.count);
    totals.total += num(row.total);
    types.forEach((type) => {
      totals[type] += num(row[type]);
    });
  });
  return totals;
}

export function obligationMonthlyRows({ obligations = [], year, today = new Date() } = {}) {
  const rows = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    count: 0,
    due: 0,
    paid: 0,
    penalty: 0,
    remaining: 0,
    overdue: 0,
  }));

  obligations.forEach((item) => {
    const month = Math.floor(num(item.period_month));
    if (month < 1 || month > 12) return;
    if (item.period_year && num(item.period_year) !== num(year)) return;
    const row = rows[month - 1];
    const due = num(item.amount_due);
    const paid = num(item.paid_amount);
    const penalty = num(item.penalty_amount);
    row.count += 1;
    row.due += due;
    row.paid += paid;
    row.penalty += penalty;
    row.remaining += Math.max(due + penalty - paid, 0);
    if (item.status !== "paid" && item.due_date && new Date(item.due_date) < today) row.overdue += 1;
  });

  return rows;
}

export function obligationTotals(rows = []) {
  return rows.reduce(
    (acc, row) => ({
      count: acc.count + num(row.count),
      due: acc.due + num(row.due),
      paid: acc.paid + num(row.paid),
      penalty: acc.penalty + num(row.penalty),
      remaining: acc.remaining + num(row.remaining),
      overdue: acc.overdue + num(row.overdue),
    }),
    { count: 0, due: 0, paid: 0, penalty: 0, remaining: 0, overdue: 0 }
  );
}