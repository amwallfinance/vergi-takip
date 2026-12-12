// Report 6 data: open audit findings grouped per company or per rule, plus the
// correction (Düzeltme) declarations of the year.
import { daysBetween } from "./reportPeriods";

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export function buildFindings({ findings = [], documents = [], companies = [], year, today = new Date() }) {
  const docMap = new Map(documents.map((doc) => [doc.id, doc]));
  const companyMap = new Map(companies.map((company) => [company.id, company]));

  const rows = findings
    .filter((finding) => (year === "all" ? true : num(docMap.get(finding.document)?.period_year || finding.period_year) === num(year)))
    .map((finding) => {
      const doc = docMap.get(finding.document) || null;
      const company = companyMap.get(finding.company || doc?.company);
      const opened = finding.created_date ? new Date(finding.created_date) : today;
      return {
        id: finding.id,
        companyId: company?.id || finding.company || "",
        companyName: company?.name || "",
        documentId: finding.document,
        docType: finding.doc_type || doc?.doc_type || "",
        ruleCode: finding.rule_code,
        severity: finding.severity,
        message: finding.message_tr || finding.title_tr || "",
        status: finding.status || "open",
        age: Math.max(daysBetween(opened, today), 0),
        resolvedAt: finding.resolved_at ? new Date(finding.resolved_at) : null,
      };
    });

  const open = rows.filter((row) => row.status === "open");
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const counters = {
    openErrors: open.filter((row) => row.severity === "error").length,
    openWarnings: open.filter((row) => row.severity === "warn").length,
    resolvedThisMonth: rows.filter(
      (row) => row.status === "resolved" && row.resolvedAt && row.resolvedAt >= monthStart
    ).length,
  };

  const corrections = companies
    .map((company) => {
      const count = documents.filter(
        (doc) =>
          doc.company === company.id &&
          doc.is_correction &&
          (year === "all" || num(doc.period_year) === num(year))
      ).length;
      return { companyId: company.id, companyName: company.name, count };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);

  return { rows, counters, corrections };
}

export function groupFindings(rows = [], mode = "company") {
  const keyOf = mode === "rule" ? (row) => row.ruleCode : (row) => row.companyId;
  const labelOf = mode === "rule" ? (row) => row.ruleCode : (row) => row.companyName;
  const map = new Map();
  rows.forEach((row) => {
    const key = keyOf(row);
    const group = map.get(key) || { key, label: labelOf(row), rows: [], errors: 0, warnings: 0 };
    group.rows.push(row);
    if (row.status === "open" && row.severity === "error") group.errors += 1;
    if (row.status === "open" && row.severity === "warn") group.warnings += 1;
    map.set(key, group);
  });
  return [...map.values()].sort((a, b) => b.rows.length - a.rows.length);
}