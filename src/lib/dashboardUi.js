// UI strings for the dashboard status / deadlines panel (ar / tr / en).

export const DASH_UI = {
  panel_title: {
    ar: "حالة الشركات والمواعيد القادمة",
    tr: "Şirket durumu ve yaklaşan son tarihler",
    en: "Company status and upcoming deadlines",
  },
  open_standards: { ar: "فتح معايير الامتثال", tr: "Kriterleri aç", en: "Open standards" },
  no_audit: { ar: "لم يُشغَّل تدقيق بعد", tr: "Henüz denetim yok", en: "Not audited yet" },
  no_deadlines: { ar: "لا مواعيد قريبة", tr: "Yaklaşan tarih yok", en: "No upcoming deadlines" },
  no_companies: {
    ar: "لا توجد شركات بعد",
    tr: "Henüz şirket yok",
    en: "No companies yet",
  },
  today_due: { ar: "اليوم", tr: "bugün", en: "today" },
};

export const DEADLINE_LABELS = {
  kdv: { ar: "ضريبة القيمة المضافة", tr: "KDV", en: "VAT" },
  muhtasar: { ar: "الاستقطاع والخدمات", tr: "Muhtasar", en: "Withholding" },
  sgk: { ar: "اشتراكات SGK", tr: "SGK primi", en: "SGK premiums" },
  gkv: { ar: "الضريبة المؤقتة", tr: "Geçici vergi", en: "Provisional tax" },
  kurumlar: { ar: "ضريبة الشركات", tr: "Kurumlar vergisi", en: "Corporate tax" },
  gelir: { ar: "ضريبة الدخل", tr: "Gelir vergisi", en: "Income tax" },
};

export function dt(lang, key) {
  const entry = DASH_UI[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}

export function deadlineLabel(lang, key) {
  const entry = DEADLINE_LABELS[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}

export function daysLabel(lang, days) {
  if (days <= 0) return dt(lang, "today_due");
  if (lang === "tr") return `${days} gün kaldı`;
  if (lang === "en") return `in ${days} day${days === 1 ? "" : "s"}`;
  return `بعد ${days} يوم`;
}