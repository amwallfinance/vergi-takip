// UI strings for the declaration, liability and trial balance report tabs.

export const REPORT_LEDGER_UI = {
  tab_declarations: { ar: "الإقرارات", tr: "Beyannameler", en: "Declarations" },
  tab_obligations: { ar: "المستحقات والمدفوعات", tr: "Tahakkuk / ödeme", en: "Liabilities & payments" },
  tab_trial: { ar: "ميزان المراجعة", tr: "Mizan", en: "Trial balance" },

  month: { ar: "الشهر", tr: "Ay", en: "Month" },
  year_total: { ar: "الإجمالي", tr: "Toplam", en: "Total" },
  count: { ar: "العدد", tr: "Adet", en: "Count" },

  decl_title: { ar: "الإقرارات المقدَّمة شهرياً", tr: "Aylık verilen beyannameler", en: "Declarations filed by month" },
  decl_sub: {
    ar: "المبالغ المستخرجة من كل إقرار (المستحق للدفع) مجمّعة حسب النوع والشهر",
    tr: "Her beyannameden çıkarılan tutarlar, tür ve aya göre",
    en: "Amounts extracted from each declaration (payable), grouped by type and month",
  },
  declared_total: { ar: "إجمالي المُصرَّح به", tr: "Toplam beyan", en: "Total declared" },
  declarations_count: { ar: "عدد الإقرارات", tr: "Beyanname sayısı", en: "Declarations filed" },
  no_declarations: {
    ar: "لا توجد إقرارات مؤكدة لهذه السنة بعد.",
    tr: "Bu yıl için henüz beyanname yok.",
    en: "No declarations filed for this year yet.",
  },

  obl_title: { ar: "المستحقات والمدفوعات شهرياً", tr: "Aylık tahakkuk ve ödemeler", en: "Liabilities and payments by month" },
  obl_sub: {
    ar: "ما استحق على الشركة وما دُفع فعلاً، مع الغرامات والمتبقي",
    tr: "Tahakkuk eden, ödenen, cezalar ve kalan tutar",
    en: "What was charged, what was actually paid, plus penalties and the remainder",
  },
  due: { ar: "المستحق", tr: "Tahakkuk", en: "Charged" },
  paid: { ar: "المدفوع", tr: "Ödenen", en: "Paid" },
  penalty: { ar: "غرامات", tr: "Ceza", en: "Penalties" },
  remaining: { ar: "المتبقي", tr: "Kalan", en: "Remaining" },
  overdue: { ar: "متأخر", tr: "Gecikmiş", en: "Overdue" },
  no_obligations: {
    ar: "لا توجد مستحقات مسجّلة لهذه السنة.",
    tr: "Bu yıl için kayıtlı tahakkuk yok.",
    en: "No liabilities recorded for this year.",
  },

  tb_title: { ar: "ميزان المراجعة", tr: "Mizan analizi", en: "Trial balance" },
  tb_sub: {
    ar: "الميازين المحلَّلة لهذه الشركة مع الدرجة والإشارة والفرق",
    tr: "Bu şirketin analiz edilmiş mizanları, puan, sinyal ve farkla",
    en: "Analysed trial balances for this company with score, signal and difference",
  },
  tb_empty: {
    ar: "لا يوجد ميزان محلَّل لهذه الشركة بعد.",
    tr: "Bu şirket için henüz analiz edilmiş mizan yok.",
    en: "No analysed trial balance for this company yet.",
  },
  period: { ar: "الفترة", tr: "Dönem", en: "Period" },
  accounts: { ar: "الحسابات", tr: "Hesap", en: "Accounts" },
  score: { ar: "الدرجة", tr: "Puan", en: "Score" },
  signal: { ar: "الإشارة", tr: "Sinyal", en: "Signal" },
  difference: { ar: "الفرق", tr: "Fark", en: "Difference" },
  balanced: { ar: "متوازن", tr: "Dengeli", en: "Balanced" },
  unbalanced: { ar: "غير متوازن", tr: "Dengesiz", en: "Unbalanced" },
  open_page: { ar: "فتح التحليل", tr: "Analizi aç", en: "Open analysis" },
  upload_tb: { ar: "رفع ميزان", tr: "Mizan yükle", en: "Upload trial balance" },
};

export function lt(lang, key) {
  const entry = REPORT_LEDGER_UI[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}