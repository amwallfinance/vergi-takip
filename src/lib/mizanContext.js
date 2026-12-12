// One loader for the Mizan module: the approved mizan documents of the year and
// the previous one, their account rows, the declaration context (for the
// reconciliation), the editable ters bakiye rules and the payroll months.
import { base44 } from "@/api/base44Client";
import { fileFingerprint } from "./documents";
import { loadReportContext } from "./reportContext";
import { buildPayroll } from "./payrollReport";
import { MIZAN_RULE_DEFAULTS } from "./mizan";

const APPROVED = ["approved", "approved_with_note"];
const list = (promise) => promise.then((page) => page?.items || []).catch(() => []);

// Upload the file privately and create the MIZAN document shell with the period
// and the type the user chose; no classification step is needed.
export async function createMizanDocument({ file, company, year, month, basis }) {
  const file_hash = await fileFingerprint(file);
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
  return base44.entities.TaxDocument.create({
    status: "uploaded",
    doc_type: "MIZAN",
    company,
    period_year: Number(year),
    period_month: Number(month),
    mizan_basis: basis || "cumulative",
    file_uri,
    file_name: file.name,
    file_hash,
    file_mime: file.type || "",
  });
}

export async function loadMizanContext({ year, companyId = "all" } = {}) {
  const mizanQuery = {
    doc_type: "MIZAN",
    status: { $in: APPROVED },
    period_year: { $in: [Number(year), Number(year) - 1] },
  };
  if (companyId !== "all") mizanQuery.company = companyId;

  const [ctx, mizanDocs, rules] = await Promise.all([
    loadReportContext({ years: [Number(year), Number(year) - 1], companyId }),
    list(base44.entities.TaxDocument.filter(mizanQuery, { sort: "-period_month", limit: 400 })),
    list(base44.entities.MizanBalanceRule.filter({}, { limit: 200 })),
  ]);

  const ids = mizanDocs.map((doc) => doc.id);
  const lines = ids.length
    ? await list(base44.entities.DocumentLine.filter({ document: { $in: ids } }, { limit: 12000 }))
    : [];

  const mizanLinesByDoc = new Map();
  lines.forEach((line) => {
    if (!mizanLinesByDoc.has(line.document)) mizanLinesByDoc.set(line.document, []);
    mizanLinesByDoc.get(line.document).push(line);
  });

  const payrollMonths = buildPayroll({
    docs: ctx.docs,
    linesByDoc: ctx.linesByDoc,
    fieldsByDoc: ctx.fieldsByDoc,
    sgkRates: ctx.sgkRates,
    taxSettings: ctx.taxSettings,
    tesvikRules: ctx.tesvikRules,
    year,
  });

  return {
    ...ctx,
    year,
    companyId,
    mizanDocs,
    mizanLinesByDoc,
    rules: rules.length ? rules : MIZAN_RULE_DEFAULTS.map((rule) => ({ ...rule, active: true })),
    payrollMonths,
  };
}