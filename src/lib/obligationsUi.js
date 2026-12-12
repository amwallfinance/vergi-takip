// Multilingual text for the tax obligations ledger.

const TEXT = {
  title: { ar: "المستحقات والغرامات", tr: "Tahakkuklar ve gecikme cezaları", en: "Liabilities & late penalties" },
  subtitle: {
    ar: "كل التزام ضريبي مستحق لهذه الشركة مع تاريخ الاستحقاق والغرامة المتأخرة.",
    tr: "Bu şirketin vadesi gelen tüm yükümlülükleri, son ödeme tarihi ve gecikme cezasıyla.",
    en: "Every liability due for this company, with its deadline and late penalty.",
  },
  due: { ar: "إجمالي المستحق", tr: "Toplam tahakkuk", en: "Total due" },
  paid: { ar: "المدفوع", tr: "Ödenen", en: "Paid" },
  penalties: { ar: "غرامات التأخير", tr: "Gecikme cezaları", en: "Late penalties" },
  remaining: { ar: "المتبقي", tr: "Kalan", en: "Remaining" },
  export: { ar: "تصدير التقرير", tr: "Raporu indir", en: "Export report" },
  banner: {
    ar: "لديك {count} التزام متأخر بإجمالي {amount}. حدّث حالة الدفع أو ارفع إشعار الغرامة.",
    tr: "{count} gecikmiş yükümlülük var, toplam {amount}. Ödeme durumunu güncelleyin veya ceza belgesini yükleyin.",
    en: "You have {count} overdue liabilities totalling {amount}. Update the payment status or upload the penalty notice.",
  },
  company: { ar: "الشركة", tr: "Şirket", en: "Company" },
  type: { ar: "النوع", tr: "Tür", en: "Type" },
  period: { ar: "الفترة", tr: "Dönem", en: "Period" },
  due_date: { ar: "الاستحقاق", tr: "Vade", en: "Due date" },
  amount: { ar: "المبلغ", tr: "Tutar", en: "Amount" },
  penalty: { ar: "الغرامة", tr: "Ceza", en: "Penalty" },
  days_late: { ar: "يوم تأخير", tr: "gün gecikme", en: "days late" },
  update_payment: { ar: "تحديث الدفع", tr: "Ödemeyi güncelle", en: "Update payment" },
  edit_amount: { ar: "تعديل المبلغ", tr: "Tutarı düzenle", en: "Edit amount" },
  empty: { ar: "لا توجد مستحقات مسجّلة لهذه الشركة.", tr: "Bu şirket için kayıtlı tahakkuk yok.", en: "No liabilities recorded for this company." },
  pending: { ar: "مستحق", tr: "Bekliyor", en: "Pending" },
  overdue: { ar: "متأخر", tr: "Gecikmiş", en: "Overdue" },
  partial: { ar: "سداد جزئي", tr: "Kısmi ödeme", en: "Partially paid" },
  paid_status: { ar: "مدفوع", tr: "Ödendi", en: "Paid" },
  estimated: { ar: "تقديري", tr: "tahmini", en: "estimated" },
  dialog_title: { ar: "تحديث حالة الالتزام", tr: "Yükümlülük durumunu güncelle", en: "Update liability" },
  amount_due: { ar: "المبلغ المستحق (قبل الغرامة)", tr: "Tahakkuk tutarı (ceza hariç)", en: "Amount due (before penalty)" },
  penalty_amount: { ar: "غرامة التأخير", tr: "Gecikme cezası", en: "Late penalty" },
  paid_amount: { ar: "المبلغ المدفوع", tr: "Ödenen tutar", en: "Amount paid" },
  paid_date: { ar: "تاريخ الدفع", tr: "Ödeme tarihi", en: "Payment date" },
  attachment: { ar: "ملف الدفع أو الإشعار", tr: "Ödeme / bildirim dosyası", en: "Payment or notice file" },
  attachment_hint: {
    ar: "إشعار الغرامة أو إقرار الضريبة الجديد (اختياري)",
    tr: "Ceza bildirimi veya yeni beyanname (isteğe bağlı)",
    en: "Penalty notice or the new declaration (optional)",
  },
  attached: { ar: "ملف مرفق", tr: "Dosya eklendi", en: "File attached" },
  notes: { ar: "ملاحظات", tr: "Notlar", en: "Notes" },
  save: { ar: "حفظ", tr: "Kaydet", en: "Save" },
  saving: { ar: "جارٍ الحفظ…", tr: "Kaydediliyor…", en: "Saving…" },
  cancel: { ar: "إلغاء", tr: "İptal", en: "Cancel" },
  saved: { ar: "تم تحديث حالة الالتزام", tr: "Yükümlülük güncellendi", en: "Liability updated" },
  partial_hint: {
    ar: "أدخل المبلغ المدفوع فعلياً؛ يُحتسب الباقي تلقائياً.",
    tr: "Gerçekten ödenen tutarı girin; kalan otomatik hesaplanır.",
    en: "Enter what was actually paid; the rest is calculated automatically.",
  },
  calendar_title: {
    ar: "تقويم المواعيد الضريبية",
    tr: "Vergi takvimi",
    en: "Tax deadline calendar",
  },
  calendar_today: { ar: "اليوم", tr: "Bugün", en: "Today" },
  calendar_day_empty: {
    ar: "لا توجد مواعيد مستحقة في هذا اليوم.",
    tr: "Bu günde vadesi gelen yok.",
    en: "No deadlines on this day.",
  },
  calendar_day_count: {
    ar: "{count} موعد مستحق",
    tr: "{count} vade",
    en: "{count} deadline(s)",
  },
};

export const WEEKDAYS = [
  { ar: "إثنين", tr: "Pzt", en: "Mon" },
  { ar: "ثلاثاء", tr: "Sal", en: "Tue" },
  { ar: "أربعاء", tr: "Çar", en: "Wed" },
  { ar: "خميس", tr: "Per", en: "Thu" },
  { ar: "جمعة", tr: "Cum", en: "Fri" },
  { ar: "سبت", tr: "Cmt", en: "Sat" },
  { ar: "أحد", tr: "Paz", en: "Sun" },
];

export const TYPE_LABEL = {
  kdv: { ar: "KDV", tr: "KDV", en: "VAT (KDV)" },
  muhtasar: { ar: "Muhtasar", tr: "Muhtasar", en: "Withholding (Muhtasar)" },
  sgk: { ar: "SGK", tr: "SGK", en: "Social security (SGK)" },
  gecici_vergi: { ar: "الضريبة المؤقتة", tr: "Geçici vergi", en: "Provisional tax" },
};

export function ot(lang, key) {
  const entry = TEXT[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}

export function typeLabel(lang, type) {
  const entry = TYPE_LABEL[type];
  if (!entry) return type;
  return entry[lang] || entry.en || type;
}

export function statusLabel(lang, status) {
  const map = { pending: "pending", overdue: "overdue", partial: "partial", paid: "paid_status" };
  return ot(lang, map[status] || "pending");
}