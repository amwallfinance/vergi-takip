// Helpers behind the dedicated report tabs: quarterly profit tax,
// document coverage and per-section CSV export.

import { monthName } from "./auditUi";
import { DECLARATION_TYPES } from "./documents";

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export function taxRateOf(rows = [], fallback = 25) {
  const row = rows.find((r) => num(r.taxRate) > 0);
  return row ? num(row.taxRate) : fallback;
}

export function profitQuarters(rows = [], rate = 25) {
  const quarters = [1, 2, 3, 4].map((quarter) => ({ quarter, profit: 0, tax: 0 }));
  rows.forEach((row) => {
    const index = Math.floor((num(row.month) - 1) / 3);
    if (index < 0 || index > 3) return;
    quarters[index].profit += num(row.profit);
  });
  quarters.forEach((q) => {
    q.tax = q.profit > 0 ? (q.profit * rate) / 100 : 0;
  });
  return quarters;
}

export function quarterRange(lang, quarter) {
  const start = (quarter - 1) * 3 + 1;
  return `${monthName(lang, start)} – ${monthName(lang, start + 2)}`;
}

export function documentMonths(documents = [], year) {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    total: 0,
    confirmed: 0,
    review: 0,
    sales: 0,
    purchase: 0,
    payroll: 0,
    rent: 0,
    declarations: 0,
    other: 0,
  }));

  documents.forEach((doc) => {
    const month = Math.floor(num(doc.period_month));
    if (month < 1 || month > 12) return;
    if (doc.period_year && num(doc.period_year) !== num(year)) return;
    const row = months[month - 1];
    row.total += 1;
    if (doc.status === "confirmed") row.confirmed += 1;
    else row.review += 1;
    switch (doc.doc_type) {
      case "sales_invoice":
        row.sales += 1;
        break;
      case "purchase_invoice":
        row.purchase += 1;
        break;
      case "payroll":
        row.payroll += 1;
        break;
      case "rent_receipt":
        row.rent += 1;
        break;
      default:
        if (DECLARATION_TYPES.includes(doc.doc_type)) row.declarations += 1;
        else row.other += 1;
    }
  });

  return months;
}

export function downloadSectionCsv({ filename, columns, rows = [], footer }) {
  const cell = (row, column) => {
    const raw = column.value ? column.value(row) : row[column.key];
    return String(raw ?? "").replace(/;/g, ",");
  };
  const lines = [
    columns.map((c) => c.label),
    ...rows.map((row) => columns.map((column) => cell(row, column))),
  ];
  if (footer) lines.push(columns.map((column) => cell(footer, column)));

  const csv = lines.map((line) => line.join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}