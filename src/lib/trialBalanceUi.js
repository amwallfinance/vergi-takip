// Multilingual text for the trial balance analysis section.

const TEXT = {
  title: { ar: "تحليل ميزان الحسابات", tr: "Mizan analizi", en: "Trial balance analysis" },
  subtitle: {
    ar: "ارفع ميزان الحسابات ليُقرأ بنداً بنداً، ويُفحص آلياً، ويُكتب رأي مهني فيه.",
    tr: "Mizanı yükleyin; satır satır okunur, otomatik denetlenir ve hakkında mesleki görüş yazılır.",
    en: "Upload the trial balance: it is read line by line, checked automatically and given a professional opinion.",
  },
  company: { ar: "الشركة", tr: "Şirket", en: "Company" },
  period: { ar: "الفترة", tr: "Dönem", en: "Period" },
  month: { ar: "الشهر", tr: "Ay", en: "Month" },
  year: { ar: "السنة", tr: "Yıl", en: "Year" },
  upload_hint: {
    ar: "PDF أو Excel (CSV) أو صورة لميزان الحسابات",
    tr: "Mizanın PDF, Excel (CSV) veya görüntüsü",
    en: "PDF, Excel (CSV) or an image of the trial balance",
  },
  analyzing: {
    ar: "جارٍ قراءة الميزان وتحليله… قد يستغرق دقيقة",
    tr: "Mizan okunuyor ve analiz ediliyor… bir dakika sürebilir",
    en: "Reading and analysing the trial balance… this can take a minute",
  },
  history: { ar: "الميازين المحلَّلة", tr: "Analiz edilen mizanlar", en: "Analysed trial balances" },
  no_records: {
    ar: "لا يوجد ميزان محلَّل بعد لهذه الشركة.",
    tr: "Bu şirket için henüz analiz edilmiş mizan yok.",
    en: "No analysed trial balance for this company yet.",
  },
  empty: { ar: "لا توجد شركات. أنشئ شركة أولاً.", tr: "Şirket yok. Önce bir şirket oluşturun.", en: "No companies yet. Create a company first." },
  select_hint: {
    ar: "اختر ميزاناً من القائمة لعرض تحليله ورأيه.",
    tr: "Analizini ve görüşünü görmek için listeden bir mizan seçin.",
    en: "Pick a trial balance from the list to see its analysis and opinion.",
  },
  total_debit: { ar: "إجمالي المدين", tr: "Toplam borç", en: "Total debit" },
  total_credit: { ar: "إجمالي الدائن", tr: "Toplam alacak", en: "Total credit" },
  difference: { ar: "الفرق", tr: "Fark", en: "Difference" },
  score: { ar: "درجة التحليل", tr: "Analiz puanı", en: "Analysis score" },
  accounts_count: { ar: "عدد الحسابات", tr: "Hesap sayısı", en: "Accounts" },
  balanced: { ar: "الميزان متوازن", tr: "Mizan dengeli", en: "Trial balance is balanced" },
  unbalanced: { ar: "الميزان غير متوازن", tr: "Mizan dengeli değil", en: "Trial balance is not balanced" },
  checks: { ar: "الفحوص الآلية", tr: "Otomatik kontroller", en: "Automated checks" },
  accounts: { ar: "حسابات الميزان", tr: "Mizan hesapları", en: "Trial balance accounts" },
  search_accounts: { ar: "بحث بالرمز أو الاسم", tr: "Kod veya ada göre ara", en: "Search by code or name" },
  code: { ar: "الرمز", tr: "Kod", en: "Code" },
  name: { ar: "الحساب", tr: "Hesap", en: "Account" },
  debit: { ar: "مدين", tr: "Borç", en: "Debit" },
  credit: { ar: "دائن", tr: "Alacak", en: "Credit" },
  balance: { ar: "الرصيد", tr: "Bakiye", en: "Balance" },
  total: { ar: "الإجمالي", tr: "Toplam", en: "Total" },
  show_more: { ar: "عرض المزيد", tr: "Daha fazla göster", en: "Show more" },
  opinion: { ar: "الرأي المهني", tr: "Mesleki görüş", en: "Professional opinion" },
  opinion_empty: {
    ar: "لم يُكتب رأي بعد لهذا الميزان.",
    tr: "Bu mizan için henüz görüş yazılmadı.",
    en: "No opinion written for this trial balance yet.",
  },
  notes: { ar: "ملاحظات القراءة", tr: "Okuma notları", en: "Reading notes" },
  reanalyze: { ar: "تحليل مجدداً", tr: "Yeniden analiz et", en: "Analyse again" },
  open_file: { ar: "فتح الملف", tr: "Dosyayı aç", en: "Open file" },
  failed: { ar: "فشل التحليل", tr: "Analiz başarısız", en: "Analysis failed" },
  status_uploaded: { ar: "بانتظار التحليل", tr: "Analiz bekliyor", en: "Awaiting analysis" },
  status_analyzing: { ar: "قيد التحليل", tr: "Analiz ediliyor", en: "Analysing" },
  status_ready: { ar: "محلَّل", tr: "Analiz edildi", en: "Analysed" },
  status_failed: { ar: "فشل", tr: "Başarısız", en: "Failed" },
  signal_green: { ar: "سليم", tr: "Sağlıklı", en: "Healthy" },
  signal_yellow: { ar: "يحتاج مراجعة", tr: "İncelenmeli", en: "Needs review" },
  signal_red: { ar: "خطر", tr: "Riskli", en: "At risk" },
  check_pass: { ar: "سليم", tr: "Uygun", en: "Pass" },
  check_warn: { ar: "تنبيه", tr: "Uyarı", en: "Warning" },
  check_fail: { ar: "خلل", tr: "Hata", en: "Fail" },
  no_company: { ar: "اختر شركة أولاً", tr: "Önce şirket seçin", en: "Select a company first" },
};

export const CHECK_LABEL = {
  balance: { ar: "توازن المدين والدائن", tr: "Borç–alacak dengesi", en: "Debit equals credit" },
  account_count: { ar: "اكتمال عدد الحسابات", tr: "Hesap sayısı yeterliliği", en: "Account coverage" },
  empty_rows: { ar: "حسابات بلا حركة", tr: "Hareketsiz hesaplar", en: "Rows without amounts" },
  negative_amounts: { ar: "مبالغ سالبة", tr: "Negatif tutarlar", en: "Negative amounts" },
  missing_codes: { ar: "حسابات بلا رمز", tr: "Kodu olmayan hesaplar", en: "Accounts without a code" },
  concentration: { ar: "تركز في حساب واحد", tr: "Tek hesapta yoğunlaşma", en: "Concentration in one account" },
  cash_negative: { ar: "أرصدة نقدية سالبة", tr: "Negatif kasa/banka bakiyesi", en: "Negative cash or bank balances" },
  vat_accounts: { ar: "حسابات ضريبة القيمة المضافة", tr: "KDV hesapları", en: "VAT accounts" },
};

export function tb(lang, key) {
  const entry = TEXT[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}

export function checkLabel(lang, code) {
  const entry = CHECK_LABEL[code];
  if (!entry) return code;
  return entry[lang] || entry.en || code;
}