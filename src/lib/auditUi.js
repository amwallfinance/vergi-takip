// UI strings for the compliance audit screens (ar / tr / en).

export const AUDIT_UI = {
  title: {
    ar: "معايير الامتثال الضريبي",
    tr: "Uyum Kriterleri",
    en: "Compliance standards",
  },
  subtitle: {
    ar: "36 معياراً تُفحص آلياً على مستندات الفترة، مع إشارة خطر لكل معيار",
    tr: "Dönem belgeleri üzerinde otomatik denetlenen 36 kriter, her biri için risk sinyali",
    en: "36 standards checked automatically against the period documents, each with a risk signal",
  },
  company: { ar: "الشركة", tr: "Şirket", en: "Company" },
  period: { ar: "الفترة", tr: "Dönem", en: "Period" },
  month: { ar: "الشهر", tr: "Ay", en: "Month" },
  year: { ar: "السنة", tr: "Yıl", en: "Year" },
  run: { ar: "تشغيل التدقيق", tr: "Denetimi çalıştır", en: "Run audit" },
  rerun: { ar: "إعادة التشغيل", tr: "Yeniden çalıştır", en: "Run again" },
  running: { ar: "جارٍ التدقيق...", tr: "Denetleniyor...", en: "Auditing..." },
  score: { ar: "درجة الامتثال", tr: "Uyum puanı", en: "Compliance score" },
  signal: { ar: "الإشارة", tr: "Sinyal", en: "Signal" },
  "signal.green": { ar: "أخضر — سليم", tr: "Yeşil — uygun", en: "Green — healthy" },
  "signal.yellow": { ar: "أصفر — ناقص", tr: "Sarı — eksik", en: "Yellow — incomplete" },
  "signal.red": { ar: "أحمر — خطر", tr: "Kırmızı — riskli", en: "Red — at risk" },
  passed: { ar: "ناجح", tr: "Geçti", en: "Passed" },
  warnings: { ar: "ناقص", tr: "Eksik", en: "Incomplete" },
  failed: { ar: "مخالف", tr: "İhlal", en: "Failed" },
  checks: { ar: "معيار", tr: "kriter", en: "standards" },
  issues_only: { ar: "الملاحظات فقط", tr: "Sadece bulgular", en: "Issues only" },
  all: { ar: "الكل", tr: "Tümü", en: "All" },
  no_audit: { ar: "لا يوجد تدقيق لهذه الفترة بعد", tr: "Bu dönem için henüz denetim yok", en: "No audit for this period yet" },
  no_audit_hint: {
    ar: "شغّل التدقيق لفحص مستندات الشركة على 36 معياراً",
    tr: "Şirket belgelerini 36 kritere göre denetlemek için çalıştırın",
    en: "Run the audit to check the company documents against 36 standards",
  },
  last_run: { ar: "آخر تشغيل", tr: "Son çalıştırma", en: "Last run" },
  reason: { ar: "سبب التحذير", tr: "Uyarı nedeni", en: "Why it flagged" },
  reason_fail: { ar: "سبب المخالفة", tr: "İhlal nedeni", en: "Why it failed" },
  expected: { ar: "المتوقع", tr: "Beklenen", en: "Expected" },
  actual: { ar: "الفعلي", tr: "Gerçekleşen", en: "Actual" },
  difference: { ar: "الفرق", tr: "Fark", en: "Difference" },
  due: { ar: "الموعد", tr: "Son tarih", en: "Due" },
  related: { ar: "المستندات", tr: "Belgeler", en: "Documents" },
  ignore: { ar: "تجاهل", tr: "Yoksay", en: "Ignore" },
  resolve: { ar: "تم الحل", tr: "Çözüldü", en: "Resolve" },
  reopen: { ar: "إرجاع", tr: "Geri aç", en: "Reopen" },
  open: { ar: "مفتوح", tr: "Açık", en: "Open" },
  ignored: { ar: "متجاهَل", tr: "Yoksayıldı", en: "Ignored" },
  resolved: { ar: "محلول", tr: "Çözüldü", en: "Resolved" },
  run_ok: { ar: "تم تشغيل التدقيق", tr: "Denetim tamamlandı", en: "Audit completed" },
  no_company: { ar: "أضف شركة أولاً", tr: "Önce şirket ekleyin", en: "Add a company first" },
  all_clear: {
    ar: "كل المعايير سليمة",
    tr: "Tüm kriterler uygun",
    en: "All standards passed",
  },
  home_card: { ar: "الامتثال الضريبي", tr: "Vergi uyumu", en: "Tax compliance" },
  home_open: { ar: "فتح معايير الامتثال", tr: "Kriterleri aç", en: "Open standards" },
  home_empty: { ar: "لم يُشغّل أي تدقيق لهذه الفترة", tr: "Bu dönem için denetim çalıştırılmadı", en: "No audit run for this period" },
  standards_title: { ar: "حالة المعايير الـ36", tr: "36 Kriterin Durumu", en: "Status of the 36 standards" },
  standards_hint: {
    ar: "اضغط على أي معيار لعرض حالته وسبب الخطأ أو التحذير والتفاصيل المرتبطة به",
    tr: "Durumu, hata/uyarı nedenini ve ayrıntıları görmek için bir kritere dokunun",
    en: "Select any standard to see its status, why it flagged and the related details",
  },
  not_evaluated: { ar: "غير مُقيَّم", tr: "Değerlendirilmedi", en: "Not evaluated" },
  not_evaluated_hint: {
    ar: "لم يُنتج هذا التدقيق نتيجة لهذا المعيار. أعد تشغيل التدقيق لتحديثه.",
    tr: "Bu denetim bu kriter için sonuç üretmedi. Güncellemek için denetimi yeniden çalıştırın.",
    en: "This audit produced no result for this standard. Run the audit again to refresh it.",
  },
  pass_note: {
    ar: "هذا المعيار مستوفى في الفترة المحددة، ولا يحتاج أي إجراء.",
    tr: "Bu kriter seçilen dönemde karşılanıyor; işlem gerekmiyor.",
    en: "This standard is met for the selected period; no action needed.",
  },
};

export function at(lang, key) {
  const entry = AUDIT_UI[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}

export const MONTHS = {
  ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  tr: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

export function monthName(lang, month) {
  const list = MONTHS[lang] || MONTHS.en;
  return list[Number(month) - 1] || String(month);
}

export const SIGNAL_CLASS = {
  green: "bg-traffic-green",
  yellow: "bg-traffic-amber",
  red: "bg-traffic-red",
};

export const SIGNAL_TEXT_CLASS = {
  green: "text-traffic-green",
  yellow: "text-traffic-amber",
  red: "text-traffic-red",
};