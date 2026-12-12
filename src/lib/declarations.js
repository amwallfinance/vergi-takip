// Pipeline helpers: upload -> classify -> extract -> approve.
// AI only reads; every decision here is deterministic code.
import { base44 } from "@/api/base44Client";
import { fileFingerprint } from "@/lib/documents";
import { KURUMLAR_PART_IDS } from "@/lib/kdvDeclarations";
import { runCrossRules, runDraftRules } from "@/lib/taxRules";
import { upsertWorkplaceForCompany } from "@/lib/workplace";

export const MAX_FILE_MB = 20;

export const MONTHLY_TYPES = [
  "KDV1",
  "KDV2",
  "MUHSGK",
  "DAMGA",
  "TAHAKKUK",
  "MAKBUZ",
  "SGK_HIZMET",
  "SGK_TAHAKKUK",
  "GIB_TAHAKKUK",
  "POS_REPORT",
  "MIZAN",
  "KURUM_GECICI",
  "GELIR_GECICI",
];

export const isMonthly = (docType) => MONTHLY_TYPES.includes(docType);

// Upload the file privately and create the TaxDocument shell. No type is chosen here.
export async function createDeclaration(file) {
  const file_hash = await fileFingerprint(file);
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
  return base44.entities.TaxDocument.create({
    status: "uploaded",
    doc_type: "UNKNOWN",
    file_uri,
    file_name: file.name,
    file_hash,
    file_mime: file.type || "",
  });
}

export async function findReupload(fileHash) {
  if (!fileHash) return null;
  const page = await base44.entities.TaxDocument.filter(
    { file_hash: fileHash, status: { $nin: ["rejected", "superseded"] } },
    { limit: 1 }
  );
  return page.items?.[0] || null;
}

export async function classifyDeclaration(documentId) {
  const res = await base44.functions.invoke("classifyTaxDeclaration", { document_id: documentId });
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
}

export async function extractDeclaration(documentId, section) {
  const res = await base44.functions.invoke("extractTaxDeclaration", { document_id: documentId, section });
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
}

// The corporate tax return is too large for one call: read it part by part,
// one call per part, so repeated labels never get mixed up.
export async function extractDeclarationAll(documentId, docType, onPart) {
  if (docType !== "KURUMLAR") return extractDeclaration(documentId);
  let last = null;
  for (let index = 0; index < KURUMLAR_PART_IDS.length; index += 1) {
    const part = KURUMLAR_PART_IDS[index];
    if (onPart) onPart(part, index + 1, KURUMLAR_PART_IDS.length);
    last = await extractDeclaration(documentId, part);
  }
  return last;
}

export async function loadExtracted(extractedId) {
  if (!extractedId) return null;
  return base44.entities.ExtractedData.get(extractedId).catch(() => null);
}

export async function saveFields(extractedId, fields, confidence) {
  return base44.entities.ExtractedData.update(extractedId, {
    fields,
    ...(confidence !== undefined ? { confidence } : {}),
  });
}

export async function logEdit({ doc, field, oldValue, newValue, reason, user }) {
  return base44.entities.EditLog.create({
    document: doc.id,
    company: doc.company || "",
    field_code: field.code,
    field_label: field.label || "",
    old_value: oldValue ?? "",
    new_value: newValue ?? "",
    reason: reason || "",
    user_id: user?.id || "",
    user_email: user?.email || "",
    edited_at: new Date().toISOString(),
  });
}

export async function fetchSettings() {
  const page = await base44.entities.TaxSetting.filter({}, { limit: 200 }).catch(() => ({ items: [] }));
  const map = {};
  (page.items || []).forEach((s) => {
    map[s.key] = s;
  });
  return map;
}

export async function fetchActiveRuleCodes() {
  const page = await base44.entities.RuleDefinition.filter({}, { limit: 200 }).catch(() => ({ items: [] }));
  const items = page.items || [];
  if (!items.length) return null;
  return new Set(items.filter((r) => r.active !== false).map((r) => r.code));
}

// Cross context: the approved declaration of the previous period and any other
// approved declaration covering the same company + type + period.
export async function fetchSgkRates() {
  const page = await base44.entities.SgkRate.filter({}, { sort: "-valid_from", limit: 50 }).catch(() => ({ items: [] }));
  return page.items || [];
}

// The SGK documents of the same month: the service list, its accrual slip and the
// withholding declaration, each with its boxes and employee rows.
const SGK_RELATED = ["SGK_HIZMET", "SGK_TAHAKKUK", "MUHSGK"];

async function fetchSgkRelated(doc) {
  if (!SGK_RELATED.includes(doc?.doc_type) || !doc.company || !doc.period_year || !doc.period_month) return [];
  const page = await base44.entities.TaxDocument.filter(
    {
      company: doc.company,
      period_year: doc.period_year,
      period_month: doc.period_month,
      doc_type: { $in: SGK_RELATED },
      status: { $in: ["approved", "approved_with_note"] },
    },
    { limit: 40 }
  ).catch(() => ({ items: [] }));

  const docs = (page.items || []).filter((item) => item.id !== doc.id);
  if (!docs.length) return [];

  const extracted = await Promise.all(docs.map((item) => (item.extracted_id ? loadExtracted(item.extracted_id) : null)));
  const linePage = await base44.entities.DocumentLine.filter(
    { document: { $in: docs.map((item) => item.id) } },
    { limit: 2000 }
  ).catch(() => ({ items: [] }));

  return docs.map((item, index) => ({
    doc: item,
    fields: extracted[index]?.fields || [],
    lines: (linePage.items || []).filter((line) => line.document === item.id),
  }));
}

// A GİB accrual slip belongs to one declaration (linked by company + period +
// main tax code). The declaration carries the slip that proves its due amount.
const GIB_LINKED_TYPES = ["KDV1", "MUHSGK", "KURUM_GECICI", "GELIR_GECICI"];

async function fetchGibContext(doc) {
  const out = { linked: null, slips: [], prevSlip: null };
  if (!doc?.id) return out;

  if (doc.doc_type === "GIB_TAHAKKUK") {
    if (doc.linked_document) {
      const target = await base44.entities.TaxDocument.get(doc.linked_document).catch(() => null);
      if (target) {
        const extracted = target.extracted_id ? await loadExtracted(target.extracted_id) : null;
        out.linked = { doc: target, fields: extracted?.fields || [] };
      }
    }

    // Previous month's KDV slip, for the carried-VAT chain.
    if (doc.company && doc.period_year && doc.period_month) {
      const month = doc.period_month === 1 ? 12 : doc.period_month - 1;
      const year = doc.period_month === 1 ? doc.period_year - 1 : doc.period_year;
      const page = await base44.entities.TaxDocument.filter(
        {
          company: doc.company,
          doc_type: "GIB_TAHAKKUK",
          period_year: year,
          period_month: month,
          ana_vergi_kodu: "0015",
          status: { $nin: ["rejected", "superseded"] },
        },
        { limit: 1 }
      ).catch(() => ({ items: [] }));
      const previous = page.items?.[0];
      if (previous && previous.id !== doc.id) {
        out.prevSlip = { doc: previous, lines: await fetchDocumentLines(previous.id) };
      }
    }

    return out;
  }

  if (GIB_LINKED_TYPES.includes(doc.doc_type)) {
    const page = await base44.entities.TaxDocument.filter(
      {
        linked_document: doc.id,
        doc_type: "GIB_TAHAKKUK",
        status: { $nin: ["rejected", "superseded"] },
      },
      { limit: 5 }
    ).catch(() => ({ items: [] }));
    out.slips = page.items || [];
  }

  return out;
}

// The POS reports of the same month: the card sales each bank reported, compared
// with the card sales declared on the KDV 1.
async function fetchPosReports(doc) {
  if (!doc?.company || !doc?.period_year || !doc?.period_month) return [];
  const page = await base44.entities.TaxDocument.filter(
    {
      company: doc.company,
      doc_type: "POS_REPORT",
      period_year: doc.period_year,
      period_month: doc.period_month,
      status: { $nin: ["rejected", "superseded"] },
    },
    { limit: 100 }
  ).catch(() => ({ items: [] }));
  return page.items || [];
}

export async function fetchCrossContext(doc) {
  if (!doc?.company || !doc?.doc_type || !doc?.period_year) {
    return { previous: null, previousFields: null, conflicts: [], related: [] };
  }

  const key = {
    company: doc.company,
    doc_type: doc.doc_type,
    period_year: doc.period_year,
    status: { $in: ["approved", "approved_with_note"] },
  };
  if (doc.period_month) key.period_month = doc.period_month;
  if (doc.period_quarter) key.period_quarter = doc.period_quarter;

  const samePeriod = await base44.entities.TaxDocument.filter(key, { limit: 10 }).catch(() => ({ items: [] }));
  const conflicts = (samePeriod.items || []).filter((d) => d.id !== doc.id);

  let previous = null;
  if (doc.period_month) {
    const month = doc.period_month === 1 ? 12 : doc.period_month - 1;
    const year = doc.period_month === 1 ? doc.period_year - 1 : doc.period_year;
    const prevPage = await base44.entities.TaxDocument.filter(
      {
        company: doc.company,
        doc_type: doc.doc_type,
        period_year: year,
        period_month: month,
        status: { $in: ["approved", "approved_with_note"] },
      },
      { sort: "-version", limit: 1 }
    ).catch(() => ({ items: [] }));
    previous = prevPage.items?.[0] || null;
  }

  const previousFields = previous?.extracted_id
    ? (await loadExtracted(previous.extracted_id))?.fields || null
    : null;

  const related = await fetchSgkRelated(doc);
  const gib = await fetchGibContext(doc);
  const pos = await fetchPosReports(doc);

  return {
    previous,
    previousFields,
    conflicts,
    related,
    pos,
    linked: gib.linked,
    slips: gib.slips,
    prevSlip: gib.prevSlip,
  };
}

export function draftFindings({ doc, fields, lines, company, settings, sgkRates, activeCodes }) {
  return runDraftRules({
    doc,
    fields,
    lines,
    company,
    settings,
    sgkRates,
    tolerance: settings?.tolerance?.value,
    activeCodes,
  });
}

export async function crossFindings({ doc, fields, lines, settings, sgkRates, activeCodes }) {
  const ctx = await fetchCrossContext(doc);
  const findings = runCrossRules({
    doc,
    fields,
    lines,
    previous: ctx.previous,
    previousFields: ctx.previousFields,
    conflicts: ctx.conflicts,
    related: ctx.related,
    pos: ctx.pos,
    linked: ctx.linked,
    slips: ctx.slips,
    prevSlip: ctx.prevSlip,
    tolerance: settings?.tolerance?.value,
    sgkRates,
    activeCodes,
  });
  return { findings, ctx };
}

export async function fetchDocumentLines(documentId) {
  if (!documentId) return [];
  const page = await base44.entities.DocumentLine.filter(
    { document: documentId },
    { sort: "index", limit: 2000 }
  ).catch(() => ({ items: [] }));
  return page.items || [];
}

// Approval locks the declaration, stores its findings and supersedes the version it corrects.
// An approved MUHSGK also teaches the company its SGK workplace registry number.
export async function approveDeclaration({ doc, findings, note, user, fields }) {
  const status = note ? "approved_with_note" : "approved";

  await base44.entities.AuditFinding.deleteMany({ document: doc.id }).catch(() => null);
  if (findings.length) {
    await base44.entities.AuditFinding.bulkCreate(
      findings.map((f) => ({
        document: doc.id,
        company: doc.company || "",
        doc_type: doc.doc_type,
        period_year: doc.period_year || null,
        period_month: doc.period_month || null,
        rule_code: f.rule_code,
        phase: f.phase,
        severity: f.severity,
        title_tr: f.title_tr,
        message_tr: f.message_tr,
        field_code: f.field_code || "",
        status: "open",
      }))
    );
  }

  if (doc.is_correction && doc.supersedes) {
    await base44.entities.TaxDocument.update(doc.supersedes, {
      status: "superseded",
      superseded_by: doc.id,
    }).catch(() => null);
  }

  const updated = await base44.entities.TaxDocument.update(doc.id, {
    status,
    approved_by: user?.email || "",
    approved_at: new Date().toISOString(),
    approval_note: note || "",
    error: "",
  });

  if (doc.doc_type === "MUHSGK" && doc.company) {
    const read = (code) => (fields || []).find((field) => field.code === code)?.value || "";
    const sicil = read("1003A.0.SICIL");
    if (sicil) {
      await upsertWorkplaceForCompany({
        companyId: doc.company,
        sicilRaw: sicil,
        unvan: read("1003A.0.UNVAN"),
        sgm: "",
      }).catch(() => null);
    }
  }

  return updated;
}

// Reopening keeps every record: it only opens a new editable version.
export async function reopenDeclaration(doc) {
  return base44.entities.TaxDocument.update(doc.id, {
    status: "draft",
    version: (doc.version || 1) + 1,
    approved_by: "",
    approved_at: null,
    approval_note: "",
  });
}

// Removes a declaration together with everything the pipeline created for it.
export async function deleteDeclaration(doc) {
  await base44.entities.ExtractedData.deleteMany({ document: doc.id });
  await base44.entities.DocumentLine.deleteMany({ document: doc.id });
  await base44.entities.AuditFinding.deleteMany({ document: doc.id });
  await base44.entities.EditLog.deleteMany({ document: doc.id });
  await base44.entities.TaxDocument.delete(doc.id);
}

export async function signedFileUrl(fileUri) {
  if (!fileUri) return "";
  const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 3600 });
  return signed_url;
}