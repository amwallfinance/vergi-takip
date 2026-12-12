// Shared document helpers for the upload / extraction flow.

export const DOC_TYPES = [
  "sales_invoice",
  "purchase_invoice",
  "retail_receipt",
  "waybill",
  "bank_statement",
  "bank_receipt",
  "check_note",
  "payroll",
  "rent_receipt",
  "contract",
  "kdv1_declaration",
  "kdv2_declaration",
  "muhtasar_declaration",
  "sgk_declaration",
  "damga_declaration",
  "gecici_vergi_declaration",
  "kurumlar_declaration",
  "kv_artirim_declaration",
  "kdv_artirim_declaration",
  "stok_beyan_declaration",
  "gekap_declaration",
  "other",
];

// Document types that are tax filings (grouped together in reports / audits).
export const DECLARATION_TYPES = [
  "kdv1_declaration",
  "kdv2_declaration",
  "muhtasar_declaration",
  "sgk_declaration",
  "damga_declaration",
  "gecici_vergi_declaration",
  "kurumlar_declaration",
  "kv_artirim_declaration",
  "kdv_artirim_declaration",
  "stok_beyan_declaration",
  "gekap_declaration",
];

export const STATUS_VARIANT = {
  confirmed: "default",
  review: "secondary",
  processing: "outline",
  uploaded: "outline",
  failed: "destructive",
};

// Stable fingerprint of a file's content, used to detect duplicate uploads.
export async function fileFingerprint(file) {
  try {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  } catch (e) {
    return `${file.name}-${file.size}-${file.lastModified}`;
  }
}

// Document record -> editable form values (numbers kept as text for input)
export function docToForm(d) {
  return {
    company: d.company || "",
    doc_type: d.doc_type || "other",
    doc_date: d.doc_date || "",
    period_month: d.period_month ?? "",
    period_year: d.period_year ?? "",
    doc_number: d.doc_number || "",
    counterparty_name: d.counterparty_name || "",
    counterparty_vkn: d.counterparty_vkn || "",
    net_amount: d.net_amount ?? "",
    kdv_rate: d.kdv_rate ?? "",
    kdv_amount: d.kdv_amount ?? "",
    stopaj_amount: d.stopaj_amount ?? "",
    total_amount: d.total_amount ?? "",
    notes: d.notes || "",
    extra_fields: (d.extra_fields || []).map((f) => ({ label: f.label || "", value: f.value || "" })),
    declaration_fields: (d.declaration_fields || []).map((f) => ({
      code: f.code || "",
      label: f.label || "",
      group: f.group || "",
      value: f.value ?? "",
    })),
    line_items: (d.line_items || []).map((li) => ({
      description: li.description || "",
      quantity: li.quantity ?? "",
      unit_price: li.unit_price ?? "",
      kdv_rate: li.kdv_rate ?? "",
      net_amount: li.net_amount ?? "",
      kdv_amount: li.kdv_amount ?? "",
      total_amount: li.total_amount ?? "",
    })),
  };
}