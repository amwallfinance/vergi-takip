// UI strings for the dedicated report tabs (ar / tr / en).

export const REPORT_TABS_UI = {
  tab_overview: { ar: "نظرة عامة", tr: "Genel bakış", en: "Overview" },
  tab_kdv: { ar: "KDV", tr: "KDV", en: "VAT" },
  tab_sgk: { ar: "التأمينات SGK", tr: "SGK primleri", en: "SGK contributions" },
  tab_stopaj: { ar: "الاستقطاع", tr: "Stopaj", en: "Withholding" },
  tab_payroll: { ar: "الرواتب", tr: "Bordro", en: "Payroll" },
  tab_profit: { ar: "ضريبة الربح", tr: "Kazanç vergisi", en: "Profit tax" },
  tab_cost: { ar: "التكاليف الشاملة", tr: "Toplam maliyet", en: "Full cost" },
  tab_decl_fields: { ar: "Beyanname alanları", tr: "Beyanname alanları", en: "Declaration fields" },
  tab_docs: { ar: "المستندات", tr: "Belgeler", en: "Documents" },
  decl_fields_title: {
    ar: "تقرير Beyanname alanları",
    tr: "Beyanname alanları raporu",
    en: "Declaration fields report",
  },
  decl_fields_sub: {
    ar: "قيم الحقول المسحوبة من الإقرارات المرفوعة، مجمّعة لكل رمز",
    tr: "Yüklenen beyannamelerden çıkarılan alan değerlerinin kod bazında toplamı",
    en: "Values extracted from the uploaded declarations, summed per code",
  },
  decl_fields_empty: {
    ar: "لا توجد حقول بيان مسحوبة لهذه السنة — افتح ملف إقرار واحفظ حقول Beyanname alanları أولاً.",
    tr: "Bu yıl için çıkarılmış beyanname alanı yok — bir beyannameyi açıp alanları kaydedin.",
    en: "No declaration fields extracted for this year yet — open a declaration file and save its fields.",
  },
  field_code: { ar: "الرمز", tr: "Kod", en: "Code" },
  field_label: { ar: "الحقل", tr: "Alan", en: "Field" },
  field_total: { ar: "المجموع", tr: "Toplam", en: "Total" },
  field_docs: { ar: "الملفات", tr: "Dosya", en: "Files" },
  decl_files: { ar: "إقرارات", tr: "beyanname", en: "declarations" },
  decl_field_count: { ar: "حقول مسحوبة", tr: "çıkarılan alan", en: "extracted fields" },
  tab_doc_types: { ar: "حسب نوع الملف", tr: "Belge türüne göre", en: "By file type" },
  col_type: { ar: "نوع الملف", tr: "Belge türü", en: "File type" },
  files_count: { ar: "عدد الملفات", tr: "Dosya sayısı", en: "Files" },
  confirmed_files: { ar: "المستندات المؤكدة من إجمالي الملفات", tr: "Onaylı belgeler / toplam dosya", en: "Confirmed documents out of all files" },
  net_amount: { ar: "الصافي", tr: "Net tutar", en: "Net amount" },
  kdv_amount: { ar: "KDV", tr: "KDV", en: "VAT" },
  stopaj_amount: { ar: "الاستقطاع", tr: "Stopaj", en: "Withholding" },
  total_amount: { ar: "الإجمالي", tr: "Toplam tutar", en: "Total amount" },
  doc_types_title: {
    ar: "تقرير حسب نوع الملف",
    tr: "Belge türüne göre rapor",
    en: "Report by file type",
  },
  doc_types_sub: {
    ar: "الصافي والـ KDV والاستقطاع والإجمالي المسحوبة من ملفات هذه السنة",
    tr: "Bu yılın dosyalarından çıkarılan net, KDV, stopaj ve toplam tutarlar",
    en: "Net, VAT, withholding and total amounts extracted from this year's files",
  },

  year_total: { ar: "الإجمالي", tr: "Toplam", en: "Total" },
  export_section: { ar: "CSV", tr: "CSV", en: "CSV" },

  kdv_title: {
    ar: "تقرير ضريبة القيمة المضافة (KDV)",
    tr: "KDV raporu",
    en: "VAT (KDV) report",
  },
  kdv_sub: {
    ar: "المبيعات والمشتريات والـ KDV المستحقة أو المرحّلة شهرياً",
    tr: "Aylık satış, alış ve ödenecek / devreden KDV",
    en: "Monthly sales, purchases and payable or carried VAT",
  },
  purchases: { ar: "المشتريات (صافي)", tr: "Alışlar (net)", en: "Purchases (net)" },
  carry: { ar: "KDV مرحّلة", tr: "Devreden KDV", en: "Carried VAT" },

  sgk_title: {
    ar: "تقرير التأمينات الاجتماعية (SGK)",
    tr: "SGK prim raporu",
    en: "Social security (SGK) report",
  },
  sgk_sub: {
    ar: "الأجور وحصص الموظف وصاحب العمل شهرياً",
    tr: "Aylık brüt ücret, işçi ve işveren primleri",
    en: "Monthly gross wages, employee and employer contributions",
  },
  gross: { ar: "الأجر الإجمالي", tr: "Brüt ücret", en: "Gross wages" },
  sgk_employee: { ar: "حصة الموظف", tr: "İşçi primi", en: "Employee share" },
  sgk_employer: { ar: "حصة صاحب العمل", tr: "İşveren primi", en: "Employer share" },
  sgk_total: { ar: "إجمالي حصص SGK", tr: "Toplam SGK primi", en: "Total SGK contributions" },
  income_tax: { ar: "ضريبة الدخل", tr: "Gelir vergisi", en: "Income tax" },
  stamp_tax: { ar: "رسم الدمغة", tr: "Damga vergisi", en: "Stamp tax" },
  net_pay: { ar: "الصافي المدفوع", tr: "Net ödenen", en: "Net paid" },
  employer_cost: { ar: "تكلفة صاحب العمل", tr: "İşveren maliyeti", en: "Employer cost" },

  stopaj_title: {
    ar: "تقرير استقطاع الإيجار",
    tr: "Kira stopajı raporu",
    en: "Rent withholding report",
  },
  stopaj_sub: {
    ar: "أساس الإيجار والاستقطاع وضريبة القيمة المضافة على الإيجار",
    tr: "Kira matrahı, stopaj ve kira KDV'si",
    en: "Rent base, withholding and VAT on rent",
  },
  rent_base: { ar: "أساس الإيجار", tr: "Kira matrahı", en: "Rent base" },
  rent_kdv: { ar: "KDV الإيجار", tr: "Kira KDV'si", en: "Rent VAT" },
  contracts_count: { ar: "عقود الإيجار", tr: "Kira sözleşmesi", en: "Rent contracts" },
  source_docs: { ar: "من إيصالات الإيجار المرفوعة", tr: "Yüklenen kira belgelerinden", en: "From uploaded rent receipts" },
  source_contracts: { ar: "تقدير من عقود الإيجار", tr: "Kira sözleşmelerinden tahmin", en: "Estimated from rent contracts" },
  source_none: { ar: "لا توجد بيانات إيجار", tr: "Kira verisi yok", en: "No rent data" },

  profit_title: {
    ar: "تقرير ضريبة الربح (الربعية)",
    tr: "Kazanç vergisi raporu (geçici vergi)",
    en: "Profit tax report (quarterly)",
  },
  profit_sub: {
    ar: "الربح والضريبة المقدّرة لكل ربع على حدة",
    tr: "Her çeyrek için kâr ve tahmini vergi",
    en: "Profit and estimated tax for each quarter",
  },
  quarter: { ar: "الربع", tr: "Çeyrek", en: "Quarter" },
  period: { ar: "الفترة", tr: "Dönem", en: "Period" },
  profit: { ar: "الربح", tr: "Kâr", en: "Profit" },
  rate: { ar: "النسبة", tr: "Oran", en: "Rate" },
  tax_due: { ar: "الضريبة المستحقة", tr: "Ödenecek vergi", en: "Tax due" },
  profit_year: { ar: "ربح السنة", tr: "Yıllık kâr", en: "Yearly profit" },
  tax_year: { ar: "ضريبة السنة المقدّرة", tr: "Yıllık tahmini vergi", en: "Estimated tax for the year" },
  profit_note: {
    ar: "الضريبة على الربح التراكمي للربع، تُدفع في الشهر التالي لكل ربع",
    tr: "Çeyreğin kümülatif kârı üzerinden, her çeyreği takip eden ayda ödenir",
    en: "Tax on the quarter's cumulative profit, paid in the month after each quarter",
  },

  cost_title: {
    ar: "تقرير شامل للتكاليف",
    tr: "Kapsamlı maliyet raporu",
    en: "Comprehensive cost report",
  },
  cost_sub: {
    ar: "الضرائب والتأمينات والأجور الصافية وإجمالي المدفوعات",
    tr: "Vergiler, primler, net ücretler ve toplam ödemeler",
    en: "Taxes, contributions, net wages and total payouts",
  },
  taxes: { ar: "الضرائب", tr: "Vergiler", en: "Taxes" },
  net_wages: { ar: "الأجور الصافية", tr: "Net ücretler", en: "Net wages" },
  grand_total: { ar: "إجمالي المدفوعات النقدية", tr: "Toplam nakit ödeme", en: "Total cash out" },

  docs_title: {
    ar: "تقرير تغطية المستندات",
    tr: "Belge kapsama raporu",
    en: "Document coverage report",
  },
  docs_sub: {
    ar: "المستندات المستلمة والمؤكدة حسب النوع والشهر",
    tr: "Aya ve türe göre gelen ve onaylı belgeler",
    en: "Received and confirmed documents by month and type",
  },
  sales_docs: { ar: "فواتير البيع", tr: "Satış faturaları", en: "Sales invoices" },
  purchase_docs: { ar: "فواتير الشراء", tr: "Alış faturaları", en: "Purchase invoices" },
  payroll_docs: { ar: "كشوف الرواتب", tr: "Bordrolar", en: "Payroll documents" },
  rent_docs: { ar: "إيصالات الإيجار", tr: "Kira belgeleri", en: "Rent receipts" },
  declarations: { ar: "الإقرارات", tr: "Beyannameler", en: "Declarations" },
  other_docs: { ar: "أخرى", tr: "Diğer", en: "Other" },
  review_docs: { ar: "قيد المراجعة", tr: "İncelemede", en: "Under review" },
  months_empty: { ar: "أشهر بلا مستندات", tr: "Belgesiz aylar", en: "Months without documents" },
  total_docs: { ar: "إجمالي المستندات", tr: "Toplam belge", en: "Total documents" },
};

export function st(lang, key) {
  const entry = REPORT_TABS_UI[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}