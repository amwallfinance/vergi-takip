// SGK workplace registry numbers. An SGK document has no VKN: only the digits of
// the İşyeri Sicil No identify the company, so the printed format is never compared.
import { base44 } from "@/api/base44Client";

export const SICIL_LENGTH = 26;

export const sicilDigits = (value) => String(value ?? "").replace(/\D/g, "");
export const isSicil = (value) => sicilDigits(value).length === SICIL_LENGTH;

export async function listWorkplaces(companyId) {
  if (!companyId) return [];
  const page = await base44.entities.CompanyWorkplace.filter(
    { company_id: companyId },
    { sort: "sicil_no_digits", limit: 200 }
  ).catch(() => ({ items: [] }));
  return page.items || [];
}

// Add or update one workplace. The digits are the unique key.
export async function saveWorkplace({ id, company_id, sicil_no_raw, unvan, sgm, address }) {
  const digits = sicilDigits(sicil_no_raw);
  if (!isSicil(digits)) throw new Error("sicil_invalid");

  const page = await base44.entities.CompanyWorkplace.filter({ sicil_no_digits: digits }, { limit: 1 });
  const existing = page.items?.[0];
  if (existing && existing.id !== id) throw new Error("sicil_duplicate");

  const payload = {
    company_id,
    sicil_no_raw: String(sicil_no_raw || "").trim(),
    sicil_no_digits: digits,
    unvan: unvan || "",
    sgm: sgm || "",
    address: address || "",
    active: true,
  };
  if (id) return base44.entities.CompanyWorkplace.update(id, payload);
  return base44.entities.CompanyWorkplace.create(payload);
}

export async function setWorkplaceActive(workplace, active) {
  return base44.entities.CompanyWorkplace.update(workplace.id, { active });
}

// Learned from an approved MUHSGK: the declaration knows the company by its VKN.
export async function upsertWorkplaceForCompany({ companyId, sicilRaw, unvan, sgm }) {
  const digits = sicilDigits(sicilRaw);
  if (!companyId || !isSicil(digits)) return null;
  const page = await base44.entities.CompanyWorkplace.filter(
    { sicil_no_digits: digits },
    { limit: 1 }
  ).catch(() => ({ items: [] }));
  if (page.items?.[0]) return page.items[0];
  return base44.entities.CompanyWorkplace.create({
    company_id: companyId,
    sicil_no_raw: String(sicilRaw || "").trim(),
    sicil_no_digits: digits,
    unvan: unvan || "",
    sgm: sgm || "",
    active: true,
  });
}

// Links one SGK document to a company and keeps its registry number.
export async function linkSgkDocument(documentId, companyId) {
  const res = await base44.functions.invoke("linkSgkWorkplaces", {
    document_id: documentId,
    company_id: companyId,
  });
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
}

export async function relinkSgkDocuments() {
  const res = await base44.functions.invoke("linkSgkWorkplaces", {});
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
}