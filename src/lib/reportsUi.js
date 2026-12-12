// UI strings for the monthly reports screen (ar / tr / en).

export const REPORTS_UI = {
  title: { ar: "التقارير الشهرية", tr: "Aylık raporlar", en: "Monthly reports" },
  subtitle: {
    ar: "ملخّص شهري للمستندات والضرائب ودرجات الامتثال لكل شركة",
    tr: "Şirket bazında belge, vergi ve uyum puanlarının aylık özeti",
    en: "A monthly summary of documents, taxes and compliance scores per company",
  },
  month: { ar: "الشهر", tr: "Ay", en: "Month" },
  docs: { ar: "المستندات", tr: "Belge", en: "Documents" },
  confirmed: { ar: "مؤكدة", tr: "Onaylı", en: "Confirmed" },
  sales: { ar: "المبيعات (صافي)", tr: "Satışlar (net)", en: "Sales (net)" },
  kdv_output: { ar: "KDV المبيعات", tr: "Hesaplanan KDV", en: "Output VAT" },
  kdv_input: { ar: "KDV المشتريات", tr: "İndirilecek KDV", en: "Input VAT" },
  kdv_payable: { ar: "KDV المستحقة", tr: "Ödenecek KDV", en: "VAT payable" },
  stopaj: { ar: "استقطاع الإيجار", tr: "Kira stopajı", en: "Rent withholding" },
  total: { ar: "إجمالي الالتزام", tr: "Toplam yükümlülük", en: "Total liability" },
  gov_total: {
    ar: "إجمالي التكاليف الحكومية",
    tr: "Toplam devlet maliyeti",
    en: "Total government cost",
  },
  gov_total_note: {
    ar: "الضرائب (KDV + الاستقطاع + الضريبة المقدّرة) + حصص SGK",
    tr: "Vergiler (KDV + stopaj + tahmini vergi) + SGK primleri",
    en: "Taxes (VAT + withholding + estimated tax) + SGK contributions",
  },
  payroll_cost: { ar: "تكلفة الرواتب", tr: "Bordro maliyeti", en: "Payroll cost" },
  payroll_year: { ar: "تكلفة الرواتب للسنة", tr: "Yıllık bordro maliyeti", en: "Payroll cost for the year" },
  payroll_note: {
    ar: "تكلفة صاحب العمل (الأجر + SGK) للموظفين النشطين",
    tr: "Aktif personel için işveren maliyeti (brüt + SGK)",
    en: "Employer cost (gross + SGK) for active employees",
  },
  headcount: { ar: "الموظفون", tr: "Personel", en: "Headcount" },
  monthly_breakdown: { ar: "التفصيل الشهري", tr: "Aylık döküm", en: "Monthly breakdown" },
  chart_title: { ar: "ضريبة القيمة المضافة شهرياً", tr: "Aylık KDV", en: "VAT by month" },
  export_csv: { ar: "تصدير CSV", tr: "CSV indir", en: "Export CSV" },
  export_pdf: { ar: "تصدير PDF", tr: "PDF indir", en: "Export PDF" },
  print: { ar: "طباعة", tr: "Yazdır", en: "Print" },
  exporting: { ar: "جارٍ التصدير…", tr: "Dışa aktarılıyor…", en: "Exporting…" },
  kdv_year: { ar: "KDV المستحقة للسنة", tr: "Yıllık ödenecek KDV", en: "VAT payable for the year" },
  stopaj_year: { ar: "استقطاع الإيجار للسنة", tr: "Yıllık kira stopajı", en: "Rent withholding for the year" },
  total_year: { ar: "إجمالي الالتزام للسنة", tr: "Yıllık toplam yükümlülük", en: "Total liability for the year" },
  docs_year: { ar: "مستندات السنة المؤكدة", tr: "Yılın onaylı belgeleri", en: "Confirmed documents this year" },
  no_data: { ar: "لا توجد بيانات لهذه السنة", tr: "Bu yıl için veri yok", en: "No data for this year" },
  no_data_hint: {
    ar: "ارفع مستندات السنة لتظهر الأرقام هنا",
    tr: "Rakamların görünmesi için yılın belgelerini yükleyin",
    en: "Upload the year's documents to see figures here",
  },
  upload: { ar: "رفع مستندات", tr: "Belge yükle", en: "Upload documents" },
  estimate_note: {
    ar: "الأرقام مأخوذة من الحقول المسحوبة من الملفات المرفوعة",
    tr: "Rakamlar yüklenen dosyalardan çıkarılan alanlardan alınır",
    en: "Figures come from the fields extracted out of the uploaded files",
  },
  docs_note: {
    ar: "مسحوبة مباشرةً من الملفات المرفوعة",
    tr: "Doğrudan yüklenen dosyalardan alınır",
    en: "Taken directly from the uploaded files",
  },
};

export function rt(lang, key) {
  const entry = REPORTS_UI[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}