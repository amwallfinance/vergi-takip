// Copy for the bulk query (Toplu Sorgulama) screen — Arabic, Turkish, English.
const Q = {
  "bq.nav": { ar: "الاستعلام الجماعي", tr: "Toplu Sorgulama", en: "Bulk query" },
  "bq.title": { ar: "الاستعلام الجماعي من GİB", tr: "GİB Toplu Sorgulama", en: "Bulk GİB query" },
  "bq.subtitle": {
    ar: "اختر الشركات والفترة، والنظام يستعلم عن كل شركة يوماً بيوم ويحفظ الفواتير. الاستعلام يكمل على السيرفر حتى لو أغلقت الصفحة.",
    tr: "Şirketleri ve dönemi seçin; sistem her şirketi gün gün sorgular ve faturaları kaydeder. Sayfayı kapatsanız da sorgu sunucuda devam eder.",
    en: "Pick companies and a period; the system queries each company day by day and saves the invoices. It keeps running on the server even if you close the page.",
  },
  "bq.demo_banner": {
    ar: "وضع تجريبي: الاتصال الحقيقي بـ GİB لم يُركَّب بعد، والفواتير الظاهرة بيانات وهمية لتجربة الشاشة (عليها شارة «تجريبي»).",
    tr: "Deneme modu: GİB bağlantısı henüz kurulmadı; görünen faturalar ekranı denemek için sahte verilerdir («Deneme» etiketli).",
    en: "Demo mode: the real GİB connection isn't set up yet; the invoices shown are fake data for trying the screen (tagged “Demo”).",
  },
  "bq.tab_new": { ar: "استعلام جديد", tr: "Yeni sorgu", en: "New query" },
  "bq.tab_jobs": { ar: "عمليات الاستعلام", tr: "Sorgu işleri", en: "Query jobs" },
  "bq.tab_invoices": { ar: "الفواتير المستعلمة", tr: "Sorgulanan faturalar", en: "Queried invoices" },

  "bq.type": { ar: "نوع المستند", tr: "Belge türü", en: "Document type" },
  "bq.type.earsiv_gelen": { ar: "E-Arşiv واردة", tr: "Gelen E-Arşiv", en: "Incoming e-Archive" },
  "bq.type.earsiv_giden": { ar: "E-Arşiv صادرة", tr: "Giden E-Arşiv", en: "Outgoing e-Archive" },
  "bq.type.efatura_gelen": { ar: "E-Fatura واردة", tr: "Gelen E-Fatura", en: "Incoming e-Invoice" },
  "bq.type.efatura_giden": { ar: "E-Fatura صادرة", tr: "Giden E-Fatura", en: "Outgoing e-Invoice" },
  "bq.from": { ar: "من تاريخ", tr: "Başlangıç", en: "From" },
  "bq.to": { ar: "إلى تاريخ", tr: "Bitiş", en: "To" },
  "bq.range_hint": { ar: "31 يوماً كحد أقصى، ولا يتجاوز اليوم", tr: "En fazla 31 gün, bugünden ileri olamaz", en: "Up to 31 days, not after today" },
  "bq.companies": { ar: "الشركات", tr: "Şirketler", en: "Companies" },
  "bq.search": { ar: "بحث بالاسم أو الرقم الضريبي…", tr: "Ad veya VKN ile ara…", en: "Search by name or tax no…" },
  "bq.filter_status": { ar: "الحالة", tr: "Durum", en: "Status" },
  "bq.filter_type": { ar: "نوع الشركة", tr: "Şirket türü", en: "Company type" },
  "bq.status.active": { ar: "نشطة", tr: "Aktif", en: "Active" },
  "bq.status.passive": { ar: "موقوفة", tr: "Pasif", en: "Passive" },
  "bq.ctype.kurumlar": { ar: "شركة (Ltd/A.Ş.)", tr: "Kurumlar (Ltd/A.Ş.)", en: "Corporation" },
  "bq.ctype.sahis_bilanco": { ar: "فردية - Bilanço", tr: "Şahıs - Bilanço", en: "Sole prop. - balance sheet" },
  "bq.ctype.sahis_isletme": { ar: "فردية - İşletme", tr: "Şahıs - İşletme", en: "Sole prop. - simple" },
  "bq.select_all": { ar: "تحديد الكل", tr: "Tümünü seç", en: "Select all" },
  "bq.clear": { ar: "إلغاء التحديد", tr: "Seçimi temizle", en: "Clear" },
  "bq.selected": { ar: "محددة", tr: "seçili", en: "selected" },
  "bq.no_vkn": { ar: "بدون رقم ضريبي", tr: "VKN yok", en: "No tax no" },
  "bq.no_companies": { ar: "لا توجد شركات مطابقة", tr: "Eşleşen şirket yok", en: "No matching companies" },
  "bq.summary": { ar: "سيُنشأ {n} طلب استعلام ({c} شركة × {d} يوم)", tr: "{n} sorgu oluşturulacak ({c} şirket × {d} gün)", en: "{n} queries will be created ({c} companies × {d} days)" },
  "bq.start": { ar: "استعلام جماعي", tr: "Toplu Sorgula", en: "Run bulk query" },
  "bq.started": { ar: "بدأ الاستعلام — تقدر تتابعه في «عمليات الاستعلام»", tr: "Sorgu başladı — «Sorgu işleri»nden izleyebilirsiniz", en: "Query started — follow it under “Query jobs”" },
  "bq.err_range": { ar: "الفترة غير صحيحة (31 يوماً كحد أقصى، ولا تتجاوز اليوم)", tr: "Tarih aralığı geçersiz (en fazla 31 gün, bugünden ileri değil)", en: "Invalid range (max 31 days, not after today)" },
  "bq.err_none": { ar: "اختر شركة واحدة على الأقل", tr: "En az bir şirket seçin", en: "Select at least one company" },

  "bq.jobs_empty": { ar: "لم تبدأ أي عملية استعلام بعد", tr: "Henüz sorgu işi yok", en: "No query jobs yet" },
  "bq.job.durum.bekliyor": { ar: "في الانتظار", tr: "Bekliyor", en: "Queued" },
  "bq.job.durum.calisiyor": { ar: "جارٍ التنفيذ", tr: "Çalışıyor", en: "Running" },
  "bq.job.durum.tamamlandi": { ar: "اكتمل", tr: "Tamamlandı", en: "Completed" },
  "bq.job.durum.iptal": { ar: "أُلغي", tr: "İptal edildi", en: "Cancelled" },
  "bq.job.companies": { ar: "شركة", tr: "şirket", en: "companies" },
  "bq.job.done": { ar: "تم", tr: "Tamam", en: "Done" },
  "bq.job.failed": { ar: "أخطاء", tr: "Hata", en: "Errors" },
  "bq.job.skipped": { ar: "تخطّي", tr: "Atlanan", en: "Skipped" },
  "bq.job.invoices": { ar: "فاتورة", tr: "fatura", en: "invoices" },
  "bq.job.cancel": { ar: "إيقاف", tr: "Durdur", en: "Stop" },
  "bq.job.details": { ar: "التفاصيل", tr: "Ayrıntılar", en: "Details" },
  "bq.job.by": { ar: "بواسطة", tr: "Başlatan", en: "By" },
  "bq.job.waiting_hint": { ar: "يبدأ خلال دقيقة", tr: "Bir dakika içinde başlar", en: "Starts within a minute" },

  "bq.detail.company": { ar: "الشركة", tr: "Şirket", en: "Company" },
  "bq.detail.days": { ar: "الأيام", tr: "Günler", en: "Days" },
  "bq.detail.result": { ar: "النتيجة", tr: "Sonuç", en: "Result" },
  "bq.detail.error": { ar: "سبب الخطأ", tr: "Hata nedeni", en: "Error" },
  "bq.gorev.tamam": { ar: "تم", tr: "Tamam", en: "Done" },
  "bq.gorev.hata": { ar: "خطأ", tr: "Hata", en: "Error" },
  "bq.gorev.yetki_yok": { ar: "لا توجد صلاحية", tr: "Yetki yok", en: "No authorization" },
  "bq.gorev.atlandi": { ar: "تم تخطّيه", tr: "Atlandı", en: "Skipped" },
  "bq.gorev.bekliyor": { ar: "في الانتظار", tr: "Bekliyor", en: "Queued" },
  "bq.gorev.calisiyor": { ar: "جارٍ", tr: "Çalışıyor", en: "Running" },

  "bq.inv.empty": { ar: "لا توجد فواتير لهذه الفلاتر", tr: "Bu filtrelere uygun fatura yok", en: "No invoices for these filters" },
  "bq.inv.date": { ar: "التاريخ", tr: "Tarih", en: "Date" },
  "bq.inv.no": { ar: "رقم الفاتورة", tr: "Fatura no", en: "Invoice no" },
  "bq.inv.party": { ar: "الطرف الآخر", tr: "Karşı taraf", en: "Counterparty" },
  "bq.inv.base": { ar: "المبلغ قبل الضريبة", tr: "Matrah", en: "Net" },
  "bq.inv.vat": { ar: "KDV", tr: "KDV", en: "VAT" },
  "bq.inv.total": { ar: "الإجمالي", tr: "Toplam", en: "Total" },
  "bq.inv.demo": { ar: "تجريبي", tr: "Deneme", en: "Demo" },
  "bq.inv.count": { ar: "فاتورة", tr: "fatura", en: "invoices" },
  "bq.inv.more": { ar: "يُعرض أول 500 فاتورة — ضيّق الفلاتر", tr: "İlk 500 fatura gösteriliyor — filtreleri daraltın", en: "Showing first 500 — narrow the filters" },
};

export function tq(lang, key, vars) {
  const entry = Q[key];
  let text = entry ? entry[lang] || entry.ar : key;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v));
  return text;
}

export default Q;
