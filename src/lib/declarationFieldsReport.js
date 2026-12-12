// Report built from the "Beyanname alanları" boxes extracted on the document
// review screen (documents[].declaration_fields), grouped per declaration type
// and broken down month by month for the selected year.

import { DECLARATION_TYPES, DOC_TYPES } from "./documents";
import { docsForYear, docMonth } from "./docReports";
import { parseAmount } from "./format";

const num = (value) => {
  const n = parseAmount(value);
  return Number.isFinite(n) ? n : 0;
};

export function declarationFieldSections({ documents = [], year } = {}) {
  const groups = new Map();

  docsForYear(documents, year).forEach((doc) => {
    const type = doc.doc_type || "other";
    if (!DECLARATION_TYPES.includes(type)) return;
    const fields = Array.isArray(doc.declaration_fields) ? doc.declaration_fields : [];
    if (fields.length === 0) return;

    const month = docMonth(doc);
    if (!month) return;

    if (!groups.has(type)) {
      groups.set(type, { doc_type: type, docs: 0, fields: new Map(), monthTotals: {} });
    }
    const group = groups.get(type);
    group.docs += 1;

    fields.forEach((field) => {
      const code = String(field.code || "").trim();
      const label = String(field.label || "").trim();
      if (!code && !label) return;
      const key = code || label;
      if (!group.fields.has(key)) {
        group.fields.set(key, {
          code,
          label,
          group: field.group || "",
          values: {},
          total: 0,
          count: 0,
          hasValue: false,
        });
      }
      const entry = group.fields.get(key);
      const value = num(field.value);
      entry.values[month] = (entry.values[month] || 0) + value;
      entry.total += value;
      entry.count += 1;
      if (value !== 0) entry.hasValue = true;
      group.monthTotals[month] = (group.monthTotals[month] || 0) + value;
      if (!entry.label && label) entry.label = label;
    });
  });

  const ordered = DOC_TYPES.filter((type) => groups.has(type));
  return ordered
    .map((type) => {
      const group = groups.get(type);
      // Fields left empty (no amount on any month) stay out of the report.
      const rows = Array.from(group.fields.values()).filter((row) => row.hasValue);
      return {
        doc_type: type,
        docs: group.docs,
        rows,
        monthTotals: group.monthTotals,
        total: rows.reduce((acc, row) => acc + row.total, 0),
      };
    })
    .filter((section) => section.rows.length > 0);
}

export function declarationFieldTotals(sections = []) {
  return sections.reduce(
    (acc, section) => ({
      docs: acc.docs + section.docs,
      types: acc.types + 1,
      fields: acc.fields + section.rows.length,
    }),
    { docs: 0, types: 0, fields: 0 }
  );
}