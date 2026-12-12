// Multilingual text for the official company documents archive.

const TEXT = {
  title: { ar: "أوراق الشركة الرسمية", tr: "Resmî şirket evrakları", en: "Official company documents" },
  subtitle: {
    ar: "أرشيف أوراق الشركة الرسمية — ارفعها مرة واحدة واسحبها في أي وقت يطلبها الزبون.",
    tr: "Resmî evrak arşivi — bir kez yükleyin, müşteri istediğinde istediğiniz an indirin.",
    en: "The official document archive — upload once and download whenever the client asks.",
  },
  add: { ar: "إضافة ورقة", tr: "Evrak ekle", en: "Add document" },
  search: { ar: "ابحث باسم الورقة أو الملف…", tr: "Evrak veya dosya adı ara…", en: "Search by title or file name…" },
  all_companies: { ar: "كل الشركات", tr: "Tüm şirketler", en: "All companies" },
  empty: { ar: "لا توجد أوراق محفوظة بعد.", tr: "Henüz kayıtlı evrak yok.", en: "No documents archived yet." },
  empty_hint: {
    ar: "ابدأ برفع السجل التجاري وشهادة النشاط ولوحة الضرائب.",
    tr: "Ticaret sicil gazetesi, faaliyet belgesi ve vergi levhası ile başlayın.",
    en: "Start with the trade registry gazette, activity certificate and tax plate.",
  },
  no_result: { ar: "لا توجد نتائج مطابقة.", tr: "Eşleşen sonuç yok.", en: "No matching results." },
  download: { ar: "تنزيل", tr: "İndir", en: "Download" },
  edit: { ar: "تعديل", tr: "Düzenle", en: "Edit" },
  delete: { ar: "حذف", tr: "Sil", en: "Delete" },
  delete_confirm: {
    ar: "سيتم حذف الورقة من الأرشيف نهائياً.",
    tr: "Evrak arşivden kalıcı olarak silinecek.",
    en: "The document will be permanently removed from the archive.",
  },
  deleted: { ar: "تم حذف الورقة", tr: "Evrak silindi", en: "Document deleted" },
  dialog_add: { ar: "إضافة ورقة رسمية", tr: "Resmî evrak ekle", en: "Add official document" },
  dialog_edit: { ar: "تعديل بيانات الورقة", tr: "Evrak bilgilerini düzenle", en: "Edit document details" },
  field_title: { ar: "اسم الورقة", tr: "Evrak adı", en: "Document title" },
  field_title_hint: {
    ar: "مثال: السجل التجاري 2026",
    tr: "Örn. Ticaret sicil gazetesi 2026",
    en: "e.g. Trade registry gazette 2026",
  },
  field_category: { ar: "نوع الورقة", tr: "Evrak türü", en: "Document type" },
  field_company: { ar: "الشركة", tr: "Şirket", en: "Company" },
  field_file: { ar: "الملف (PDF أو صورة)", tr: "Dosya (PDF veya görsel)", en: "File (PDF or image)" },
  file_hint: {
    ar: "يُحفظ الملف بشكل خاص، ويُفتح برابط مؤقت عند التنزيل.",
    tr: "Dosya özel olarak saklanır, indirmede geçici bağlantıyla açılır.",
    en: "The file is stored privately and opened with a temporary link on download.",
  },
  keep_file: { ar: "اتركه فارغاً للإبقاء على الملف الحالي.", tr: "Mevcut dosya için boş bırakın.", en: "Leave empty to keep the current file." },
  field_issue_date: { ar: "تاريخ الإصدار", tr: "Düzenleme tarihi", en: "Issue date" },
  field_expiry_date: { ar: "تاريخ الانتهاء", tr: "Geçerlilik bitişi", en: "Expiry date" },
  field_notes: { ar: "ملاحظات", tr: "Notlar", en: "Notes" },
  save: { ar: "حفظ", tr: "Kaydet", en: "Save" },
  saving: { ar: "جارٍ الحفظ…", tr: "Kaydediliyor…", en: "Saving…" },
  cancel: { ar: "إلغاء", tr: "İptal", en: "Cancel" },
  saved: { ar: "تم حفظ بيانات الورقة", tr: "Evrak bilgileri kaydedildi", en: "Document details saved" },
  uploaded: { ar: "تم رفع الورقة", tr: "Evrak yüklendi", en: "Document uploaded" },
  required: { ar: "أدخل اسم الورقة واختر الشركة والملف.", tr: "Evrak adı, şirket ve dosya gerekli.", en: "Title, company and file are required." },
  expired: { ar: "منتهية", tr: "Süresi dolmuş", en: "Expired" },
  expiring: { ar: "تنتهي قريباً", tr: "Süresi doluyor", en: "Expiring soon" },
  valid: { ar: "سارية", tr: "Geçerli", en: "Valid" },
  no_expiry: { ar: "بدون تاريخ انتهاء", tr: "Bitiş tarihi yok", en: "No expiry" },
  issued: { ar: "صادرة", tr: "Düzenlenme", en: "Issued" },
  expires: { ar: "تنتهي", tr: "Bitiş", en: "Expires" },
  docs_count: { ar: "{count} ورقة", tr: "{count} evrak", en: "{count} document(s)" },
  open_archive: { ar: "أوراق الشركة", tr: "Şirket evrakları", en: "Company documents" },
};

export const CATEGORIES = [
  "ticaret_sicil",
  "faaliyet_belgesi",
  "vergi_levhasi",
  "imza_sirkuleri",
  "ortaklik_sozlesmesi",
  "kimlik_belgesi",
  "yetki_belgesi",
  "diger",
];

export const CATEGORY_LABEL = {
  ticaret_sicil: { ar: "السجل التجاري", tr: "Ticaret sicil gazetesi", en: "Trade registry gazette" },
  faaliyet_belgesi: { ar: "شهادة النشاط", tr: "Faaliyet belgesi", en: "Activity certificate" },
  vergi_levhasi: { ar: "لوحة الضرائب", tr: "Vergi levhası", en: "Tax plate" },
  imza_sirkuleri: { ar: "دائرة التوقيعات", tr: "İmza sirküleri", en: "Signature circular" },
  ortaklik_sozlesmesi: { ar: "عقد الشراكة", tr: "Ortaklık sözleşmesi", en: "Partnership agreement" },
  kimlik_belgesi: { ar: "وثيقة هوية", tr: "Kimlik belgesi", en: "ID document" },
  yetki_belgesi: { ar: "تفويض / وكالة", tr: "Yetki belgesi", en: "Authorization letter" },
  diger: { ar: "أخرى", tr: "Diğer", en: "Other" },
};

export function cd(lang, key) {
  const entry = TEXT[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}

export function categoryLabel(lang, category) {
  const entry = CATEGORY_LABEL[category];
  if (!entry) return category;
  return entry[lang] || entry.en || category;
}

export function fileSizeLabel(bytes) {
  const size = Number(bytes) || 0;
  if (size <= 0) return "—";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}