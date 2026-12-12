// Subscription plans. Prices are monthly, in Turkish lira, before VAT.
// The annual price applies the discount to 12 monthly payments.

export const ANNUAL_DISCOUNT = 0.2;

const L = (ar, tr, en) => ({ ar, tr, en });

export const pick = (value, lang) => (value ? value[lang] || value.ar : "");

export function priceFor(plan, annual) {
  return annual ? Math.round(plan.monthly * 12 * (1 - ANNUAL_DISCOUNT)) : plan.monthly;
}

export const UI = {
  title: L("الباقات والاشتراك", "Paketler ve Abonelik", "Plans & Billing"),
  subtitle: L(
    "اختر الباقة المناسبة لحجم مكتبك — يمكنك الترقية أو التخفيض في أي وقت.",
    "Büronuzun büyüklüğüne uygun paketi seçin — dilediğiniz zaman yükseltin veya düşürün.",
    "Pick the plan that fits your practice — upgrade or downgrade any time."
  ),
  monthly: L("شهري", "Aylık", "Monthly"),
  annual: L("سنوي", "Yıllık", "Annual"),
  save: L("وفّر 20%", "20% tasarruf", "Save 20%"),
  perMonth: L("شهريًا", "aylık", "per month"),
  perYear: L("سنويًا", "yıllık", "per year"),
  yearlyBilling: L("دفعة واحدة سنويًا", "Yılda tek ödeme", "Billed once a year"),
  insteadOf: L("بدل", "yerine", "instead of"),
  cta: L("اشترك الآن", "Abone ol", "Subscribe"),
  featured: L("الأكثر اختيارًا", "En çok tercih edilen", "Most popular"),
  currentPlan: L("باقتك الحالية", "Mevcut paketiniz", "Your current plan"),
  working: L("جارٍ الفتح…", "Açılıyor…", "Opening…"),
  feature: L("الميزة", "Özellik", "Feature"),
  success: L(
    "تم تفعيل اشتراكك، وقد يستغرق ظهوره لحظات.",
    "Aboneliğiniz etkinleştirildi, görünmesi birkaç saniye sürebilir.",
    "Your subscription is active; it may take a moment to appear."
  ),
  popup: L(
    "يرجى السماح بالنوافذ المنبثقة للمتابعة إلى الدفع.",
    "Ödemeye devam etmek için açılır pencerelere izin verin.",
    "Allow popups to continue to checkout."
  ),
  comparison: L("مقارنة تفصيلية", "Detaylı karşılaştırma", "Detailed comparison"),
  vatNote: L(
    "الأسعار بالليرة التركية وغير شاملة KDV.",
    "Fiyatlar TL cinsindendir ve KDV hariçtir.",
    "Prices are in Turkish lira and exclude VAT."
  ),
  pending: L(
    "الدفع عبر Stripe قيد التفعيل — سيُفتح الاشتراك فور اعتماده.",
    "Stripe ile ödeme etkinleştiriliyor — onaydan sonra abonelik açılacak.",
    "Stripe checkout is being activated and will open once it is approved."
  ),
  unlimited: L("غير محدود", "Sınırsız", "Unlimited"),
};

export const PLANS = [
  {
    id: "starter",
    name: L("الباقة الأولى", "Başlangıç", "Starter"),
    tagline: L(
      "لمكتب صغير يبدأ بأول عملائه",
      "İlk müşterileriyle başlayan küçük büro",
      "For a small office with its first clients"
    ),
    monthly: 500,
    featured: false,
    highlights: [
      L("شركة واحدة مسجلة", "1 şirket", "1 registered company"),
      L("مستخدم واحد", "1 kullanıcı", "1 user"),
      L("100 مستند مستخرج شهريًا", "Ayda 100 belge", "100 extracted documents / month"),
      L("رفع المستندات والاستخراج الآلي", "Belge yükleme ve otomatik çıkarım", "Document upload and auto extraction"),
      L("الإقرارات والمستحقات وتقارير KDV", "Beyannameler, tahakkuklar ve KDV raporları", "Declarations, obligations and VAT reports"),
    ],
  },
  {
    id: "professional",
    name: L("الباقة الثانية", "Profesyonel", "Professional"),
    tagline: L(
      "للمكاتب التي تدير عدة شركات",
      "Birden fazla şirket yöneten bürolar için",
      "For offices running several companies"
    ),
    monthly: 1000,
    featured: true,
    highlights: [
      L("حتى 5 شركات", "5 şirkete kadar", "Up to 5 companies"),
      L("3 مستخدمين", "3 kullanıcı", "3 users"),
      L("500 مستند مستخرج شهريًا", "Ayda 500 belge", "500 extracted documents / month"),
      L("ميزان الحسابات والرواتب والموظفون", "Mizan analizi, bordro ve çalışanlar", "Trial balance, payroll and employees"),
      L("كل التقارير + توقّع الضريبة والمهام", "Tüm raporlar + vergi tahmini ve görevler", "All reports + tax forecast and tasks"),
    ],
  },
  {
    id: "enterprise",
    name: L("الباقة الثالثة", "Kurumsal", "Enterprise"),
    tagline: L(
      "لمكاتب المحاسبة الكبيرة وبوابة العملاء",
      "Büyük muhasebe büroları ve müşteri portalı için",
      "For larger firms and the client portal"
    ),
    monthly: 2500,
    featured: false,
    highlights: [
      L("شركات ومستخدمون بلا حد", "Sınırsız şirket ve kullanıcı", "Unlimited companies and users"),
      L("2.000 مستند مستخرج شهريًا", "Ayda 2.000 belge", "2.000 extracted documents / month"),
      L("حسابات بوابة العملاء (عرض فقط)", "Müşteri portalı hesapları (salt okunur)", "Client portal accounts (read-only)"),
      L("تذكيرات الإقرارات الناقصة بالبريد", "Eksik beyanname e-postaları", "Missing-declaration email reminders"),
      L("أرشيف أوراق الشركة + دعم مخصص", "Şirket evrakları arşivi + öncelikli destek", "Company documents archive + dedicated support"),
    ],
  },
];

const row = (label, starter, professional, enterprise) => ({
  label,
  starter,
  professional,
  enterprise,
});

export const COMPARISON = [
  row(L("الشركات المسجلة", "Şirketler", "Companies"), L("1", "1", "1"), L("5", "5", "5"), UI.unlimited),
  row(L("المستخدمون", "Kullanıcılar", "Users"), L("1", "1", "1"), L("3", "3", "3"), UI.unlimited),
  row(
    L("المستندات المستخرجة شهريًا", "Aylık belge", "Documents / month"),
    L("100", "100", "100"),
    L("500", "500", "500"),
    L("2.000", "2.000", "2.000")
  ),
  row(L("رفع المستندات والاستخراج الآلي", "Yükleme ve otomatik çıkarım", "Upload and auto extraction"), "✓", "✓", "✓"),
  row(L("الإقرارات والمستحقات والغرامات", "Beyannameler ve tahakkuklar", "Declarations and obligations"), "✓", "✓", "✓"),
  row(L("تقارير KDV والاستقطاع والإقرارات", "KDV, stopaj ve beyanname raporları", "VAT, withholding and declaration reports"), "✓", "✓", "✓"),
  row(L("ميزان الحسابات والتحليل", "Mizan analizi", "Trial balance analysis"), "—", "✓", "✓"),
  row(L("الرواتب والموظفون (SGK)", "Bordro ve çalışanlar (SGK)", "Payroll and employees (SGK)"), "—", "✓", "✓"),
  row(L("توقّع الضريبة", "Vergi tahmini", "Tax forecast"), "—", "✓", "✓"),
  row(L("المهام والمتابعة", "Görevler", "Tasks"), "—", "✓", "✓"),
  row(L("أرشيف أوراق الشركة الرسمية", "Şirket evrakları arşivi", "Company documents archive"), "—", "✓", "✓"),
  row(L("مزامنة التقويم (Google Calendar)", "Takvim eşitleme", "Calendar sync"), "—", "✓", "✓"),
  row(L("تذكيرات الإقرارات الناقصة بالبريد", "Eksik beyanname e-postaları", "Missing-declaration reminders"), "—", "—", "✓"),
  row(L("حسابات بوابة العملاء (عرض فقط)", "Müşteri portalı hesapları", "Client portal accounts"), "—", "—", "✓"),
  row(
    L("الدعم", "Destek", "Support"),
    L("بالبريد", "E-posta", "Email"),
    L("بريد وأولوية", "E-posta ve öncelik", "Email and priority"),
    L("مخصص", "Özel", "Dedicated")
  ),
];