// UI strings for the tax forecast screen (ar / tr / en).

export const FORECAST_UI = {
  title: {
    ar: "توقّع الالتزامات الضريبية",
    tr: "Vergi yükümlülüğü tahmini",
    en: "Tax liability forecast",
  },
  subtitle: {
    ar: "احتساب آلي لما سيستحق على الشركة من مستندات الفترة المؤكدة وعقود الإيجار",
    tr: "Dönemin onaylı belgeleri ve kira sözleşmelerinden otomatik hesaplanan tutarlar",
    en: "Automatically estimated from the period's confirmed documents and rent contracts",
  },
  kdv_payable: { ar: "ضريبة القيمة المضافة المستحقة", tr: "Ödenecek KDV", en: "VAT payable" },
  stopaj: { ar: "استقطاع الإيجار (Muhtasar)", tr: "Kira stopajı (Muhtasar)", en: "Rent withholding" },
  income_tax: { ar: "الضريبة التقديرية", tr: "Tahmini vergi", en: "Estimated tax" },
  total: { ar: "إجمالي الالتزام المتوقع", tr: "Tahmini toplam yükümlülük", en: "Total estimated liability" },
  sales: { ar: "المبيعات", tr: "Satışlar", en: "Sales" },
  purchases: { ar: "المشتريات", tr: "Alışlar", en: "Purchases" },
  payroll: { ar: "الرواتب", tr: "Ücretler", en: "Payroll" },
  rent: { ar: "الإيجار", tr: "Kira", en: "Rent" },
  kdv_output: { ar: "KDV المبيعات", tr: "Hesaplanan KDV", en: "Output VAT" },
  kdv_input: { ar: "KDV المشتريات والخدمات", tr: "İndirilecek KDV", en: "Input VAT" },
  kdv_carry: { ar: "رصيد KDV مرحّل", tr: "Devreden KDV", en: "Carried VAT" },
  profit: { ar: "الربح التقديري", tr: "Tahmini kâr", en: "Estimated profit" },
  tax_rate: { ar: "نسبة الضريبة", tr: "Vergi oranı", en: "Tax rate" },
  breakdown: { ar: "تفصيل الاحتساب", tr: "Hesaplama detayı", en: "Calculation breakdown" },
  docs_confirmed: { ar: "مستندات مؤكدة", tr: "onaylı belge", en: "confirmed documents" },
  docs_pending: {
    ar: "مستندات قيد المراجعة غير محتسبة",
    tr: "incelemedeki belgeler hesaba katılmadı",
    en: "documents under review are not included",
  },
  no_docs: {
    ar: "لا توجد مستندات مؤكدة لهذه الفترة",
    tr: "Bu dönem için onaylı belge yok",
    en: "No confirmed documents for this period",
  },
  no_docs_hint: {
    ar: "ارفع مستندات الفترة وأكّدها ليُحتسب التوقع",
    tr: "Tahmin için dönem belgelerini yükleyip onaylayın",
    en: "Upload and confirm the period documents to compute a forecast",
  },
  from_contracts: { ar: "من عقود الإيجار", tr: "kira sözleşmelerinden", en: "from rent contracts" },
  from_documents: { ar: "من مستندات الإيجار", tr: "kira belgelerinden", en: "from rent documents" },
  estimate_note: {
    ar: "تقدير آلي لا يغني عن الإقرار الرسمي",
    tr: "Otomatik tahmindir, resmi beyan yerine geçmez",
    en: "An automated estimate, not a substitute for the official return",
  },
  upload: { ar: "رفع مستندات", tr: "Belge yükle", en: "Upload documents" },
};

export function ft(lang, key) {
  const entry = FORECAST_UI[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}