// Which standard fields each document type shows, plus optional label overrides.
// Labels are { ar, tr, en }. Fields not listed for a type are hidden in the review form.

const L = (ar, tr, en) => ({ ar, tr, en });

const INVOICE = ["counterparty_name", "counterparty_vkn", "net_amount", "kdv_rate", "kdv_amount", "stopaj_amount", "total_amount"];

export const FIELD_VISIBILITY = {
  sales_invoice: INVOICE,
  purchase_invoice: INVOICE,
  retail_receipt: ["counterparty_name", "net_amount", "kdv_rate", "kdv_amount", "total_amount"],
  waybill: ["counterparty_name", "counterparty_vkn", "total_amount"],
  bank_statement: ["counterparty_name", "total_amount"],
  bank_receipt: ["counterparty_name", "counterparty_vkn", "total_amount"],
  check_note: ["counterparty_name", "counterparty_vkn", "total_amount"],
  payroll: ["net_amount", "stopaj_amount", "total_amount"],
  rent_receipt: ["counterparty_name", "counterparty_vkn", "net_amount", "kdv_amount", "stopaj_amount", "total_amount"],
  contract: ["counterparty_name", "counterparty_vkn", "total_amount"],
  kdv1_declaration: ["net_amount", "kdv_amount", "total_amount"],
  kdv2_declaration: ["kdv_amount", "total_amount"],
  muhtasar_declaration: ["net_amount", "stopaj_amount", "total_amount"],
  sgk_declaration: ["net_amount", "total_amount"],
  damga_declaration: ["net_amount", "total_amount"],
  gecici_vergi_declaration: ["net_amount", "total_amount"],
  kurumlar_declaration: ["net_amount", "total_amount"],
  kv_artirim_declaration: ["net_amount", "total_amount"],
  kdv_artirim_declaration: ["net_amount", "kdv_amount", "total_amount"],
  stok_beyan_declaration: ["net_amount", "kdv_amount", "total_amount"],
  gekap_declaration: ["net_amount", "total_amount"],
  other: INVOICE,
};

export const FIELD_LABELS = {
  kdv1_declaration: {
    net_amount: L("المطرح (Matrah)", "Matrah", "Tax base"),
    kdv_amount: L("إجمالي KDV المحسوب", "Hesaplanan KDV (toplam)", "Calculated VAT (total)"),
    total_amount: L("إجمالي استحقاق KDV 1", "KDV 1 Tahakkuk Toplamı", "KDV 1 accrual total"),
  },
  kdv2_declaration: {
    kdv_amount: L("إجمالي KDV 2", "KDV2 Toplamı", "KDV 2 total"),
    total_amount: L("إجمالي استحقاق KDV 2", "KDV 2 Tahakkuk Toplamı", "KDV 2 accrual total"),
  },
  muhtasar_declaration: {
    net_amount: L("المبلغ الإجمالي المدفوع", "Ödemelerin gayrisafi tutarı", "Gross payments"),
    stopaj_amount: L("مبلغ الاحتجاز", "Vergi kesinti tutarı", "Withholding amount"),
    total_amount: L("المستحق الدفع", "Ödenecek tutar", "Amount payable"),
  },
  sgk_declaration: {
    net_amount: L("الأجر الخاضع للاشتراك", "Prime esas kazanç", "Insurable earnings"),
    total_amount: L("صافي المستحق الدفع", "Ödenecek net tutar", "Net amount payable"),
  },
  damga_declaration: {
    net_amount: L("المطرح", "Matrah", "Tax base"),
    total_amount: L("المستحق الدفع", "Ödenecek tutar", "Amount payable"),
  },
  gecici_vergi_declaration: {
    net_amount: L("مطرح الضريبة المؤقتة", "Geçici vergi matrahı", "Provisional tax base"),
    total_amount: L("الضريبة المؤقتة المستحقة", "Ödenecek geçici vergi", "Provisional tax payable"),
  },
  kurumlar_declaration: {
    net_amount: L("مطرح ضريبة الشركات", "Kurumlar vergisi matrahı", "Corporate tax base"),
    total_amount: L("الضريبة المحسوبة", "Hesaplanan kurumlar vergisi", "Calculated corporate tax"),
  },
  kv_artirim_declaration: {
    net_amount: L("أساس حساب المطرح", "Hesaplama esas matrahı", "Base for calculation"),
    total_amount: L("إجمالي الاستحقاق (4510)", "4510 KVMA tahakkuk toplamı", "4510 KVMA accrual total"),
  },
  kdv_artirim_declaration: {
    net_amount: L("أساس الزيادة", "Artırma esas tutar", "Increase base amount"),
    kdv_amount: L("مبلغ زيادة KDV", "KDV artırım tutarı", "VAT increase amount"),
    total_amount: L("إجمالي الاستحقاق (4515)", "4515 KDMA tahakkuk toplamı", "4515 KDMA accrual total"),
  },
  stok_beyan_declaration: {
    net_amount: L("إجمالي القيمة السوقية", "Toplam rayiç bedeli", "Total fair value"),
    kdv_amount: L("الضريبة المستحقة (4%)", "Ödenmesi gereken KDV", "VAT payable"),
    total_amount: L("إجمالي الاستحقاق (4520)", "4520 KDVS tahakkuk toplamı", "4520 KDVS accrual total"),
  },
  gekap_declaration: {
    net_amount: L("مبلغ GEKAP", "GEKAP tutarı", "GEKAP amount"),
    total_amount: L("إجمالي الاستحقاق (0058)", "0058 GKKP tahakkuk toplamı", "0058 GKKP accrual total"),
  },
  payroll: {
    net_amount: L("إجمالي الراتب", "Brüt ücret", "Gross salary"),
    total_amount: L("صافي الراتب", "Net ücret", "Net salary"),
  },
  rent_receipt: {
    net_amount: L("مبلغ الإيجار", "Kira bedeli", "Rent amount"),
  },
  bank_statement: {
    total_amount: L("الرصيد / الإجمالي", "Bakiye / Toplam", "Balance / total"),
  },
  bank_receipt: {
    total_amount: L("مبلغ التحويل", "İşlem tutarı", "Transfer amount"),
  },
  check_note: {
    total_amount: L("قيمة الشيك / السند", "Çek / senet tutarı", "Cheque / note amount"),
  },
  contract: {
    total_amount: L("قيمة العقد", "Sözleşme bedeli", "Contract value"),
  },
};

export function isVisible(docType, field) {
  return (FIELD_VISIBILITY[docType] || FIELD_VISIBILITY.other).includes(field);
}

export function fieldLabel(docType, field, lang, fallback) {
  const o = FIELD_LABELS[docType]?.[field];
  return o ? o[lang] || o.en : fallback;
}

// Declarations / filings have no invoice lines to edit
export const NO_LINE_ITEM_TYPES = [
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
  "bank_receipt",
  "check_note",
  "contract",
];