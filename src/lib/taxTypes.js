// UI metadata for declaration types, statuses and form sections.
import { DECLARATION_GROUPS } from "@/lib/kdvDeclarations";

export const TYPE_ORDER = [
  "KDV1",
  "KDV2",
  "MUHSGK",
  "KURUM_GECICI",
  "GELIR_GECICI",
  "KURUMLAR",
  "GELIR",
  "DAMGA",
  "TAHAKKUK",
  "MAKBUZ",
  "SGK_HIZMET",
  "SGK_TAHAKKUK",
  "GIB_TAHAKKUK",
  "POS_REPORT",
  "MIZAN",
];

export const TYPE_META = {
  KDV1: { ar: "KDV 1 — ضريبة القيمة المضافة", tr: "KDV 1 Beyannamesi", short: "KDV 1" },
  KDV2: { ar: "KDV 2 — بالمسؤولية", tr: "KDV 2 Beyannamesi", short: "KDV 2" },
  MUHSGK: { ar: "موختصار وخدمة الأقساط", tr: "Muhtasar ve Prim Hizmet", short: "MUHSGK" },
  KURUM_GECICI: { ar: "ضريبة مؤقتة — شركات", tr: "Kurum Geçici Vergi", short: "K. Geçici" },
  GELIR_GECICI: { ar: "ضريبة مؤقتة — أفراد", tr: "Gelir Geçici Vergi", short: "G. Geçici" },
  KURUMLAR: { ar: "ضريبة الشركات", tr: "Kurumlar Vergisi", short: "Kurumlar" },
  GELIR: { ar: "ضريبة الدخل السنوية", tr: "Yıllık Gelir Vergisi", short: "Gelir" },
  DAMGA: { ar: "رسم الدمغة", tr: "Damga Vergisi", short: "Damga" },
  TAHAKKUK: { ar: "قسيمة الاستحقاق", tr: "Tahakkuk Fişi", short: "Tahakkuk" },
  MAKBUZ: { ar: "إيصال تحصيل", tr: "Tahsil Makbuzu", short: "Makbuz" },
  SGK_HIZMET: { ar: "قائمة الخدمة المؤمّنة", tr: "Sigortalı Hizmet Listesi", short: "Hizmet Listesi" },
  SGK_TAHAKKUK: { ar: "قسيمة استحقاق SGK", tr: "SGK Tahakkuk Fişi", short: "SGK Tahakkuk" },
  GIB_TAHAKKUK: { ar: "قسيمة استحقاق GİB (المالية)", tr: "GİB Tahakkuk Fişi", short: "GİB Tahakkuk" },
  POS_REPORT: { ar: "تقرير مبيعات نقاط البيع (POS)", tr: "POS Satış Raporu", short: "POS Raporu" },
  MIZAN: { ar: "ميزان المراجعة", tr: "Mizan", short: "Mizan" },
  UNKNOWN: { ar: "غير معروف", tr: "Bilinmeyen", short: "?" },
};

export const STATUS_META = {
  uploaded: { ar: "مرفوع", tr: "Yüklendi", tone: "gray" },
  processing: { ar: "قيد المعالجة", tr: "İşleniyor", tone: "blue" },
  needs_type: { ar: "يحتاج تحديد النوع", tr: "Tür seçilmeli", tone: "amber" },
  needs_company: { ar: "يحتاج ربط شركة", tr: "Şirket eşleşmedi", tone: "amber" },
  draft: { ar: "مسودة", tr: "Taslak", tone: "purple" },
  approved: { ar: "معتمد", tr: "Onaylandı", tone: "green" },
  approved_with_note: { ar: "معتمد مع ملاحظة", tr: "Notla onaylandı", tone: "green" },
  rejected: { ar: "مرفوض", tr: "Reddedildi", tone: "red" },
  superseded: { ar: "مستبدل", tr: "Geçersiz kılındı", tone: "gray" },
};

export const TONE_CLASS = {
  gray: "bg-muted text-muted-foreground border-border",
  blue: "bg-primary/10 text-primary border-primary/30",
  amber: "bg-traffic-amber/10 text-traffic-amber border-traffic-amber/40",
  purple: "bg-chart-5/10 text-chart-5 border-chart-5/30",
  green: "bg-traffic-green/10 text-traffic-green border-traffic-green/40",
  red: "bg-destructive/10 text-destructive border-destructive/40",
};

const L = (meta, lang) => (lang === "tr" ? meta.tr : lang === "en" ? meta.tr : meta.ar);

export const typeLabel = (code, lang = "ar") => L(TYPE_META[code] || TYPE_META.UNKNOWN, lang);
export const shortType = (code) => (TYPE_META[code] || TYPE_META.UNKNOWN).short;
export const statusLabel = (code, lang = "ar") =>
  STATUS_META[code] ? (lang === "tr" ? STATUS_META[code].tr : STATUS_META[code].ar) : code;

const MONTHS = {
  ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  tr: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

export const monthName = (month, lang = "ar") => (MONTHS[lang] || MONTHS.ar)[Number(month) - 1] || "";

// Period nature of each declaration: monthly, quarterly (geçici vergi) or annual.
export const TYPE_PERIODICITY = {
  KDV1: "monthly",
  KDV2: "monthly",
  MUHSGK: "monthly",
  DAMGA: "monthly",
  TAHAKKUK: "monthly",
  MAKBUZ: "monthly",
  SGK_HIZMET: "monthly",
  SGK_TAHAKKUK: "monthly",
  GIB_TAHAKKUK: "monthly",
  POS_REPORT: "monthly",
  MIZAN: "monthly",
  KURUM_GECICI: "quarterly",
  GELIR_GECICI: "quarterly",
  KURUMLAR: "annual",
  GELIR: "annual",
};

export function periodicity(doc) {
  if (!doc) return "monthly";
  const known = TYPE_PERIODICITY[doc.doc_type];
  if (known) return known;
  if (doc.period_quarter) return "quarterly";
  if (doc.period_month) return "monthly";
  return "annual";
}

const QUARTER_WORD = { ar: "الربع", tr: "Çeyrek", en: "Quarter" };
const QUARTER_AR = ["الأول", "الثاني", "الثالث", "الرابع"];

const quarterOf = (doc) =>
  Number(doc.period_quarter) || (doc.period_month ? Math.ceil(Number(doc.period_month) / 3) : 0);

// Period shown by the declaration's own nature: month, quarter or year only.
export function periodLabel(doc, lang = "ar") {
  if (!doc?.period_year) return "—";
  const kind = periodicity(doc);

  if (kind === "annual") return String(doc.period_year);

  if (kind === "quarterly") {
    const q = quarterOf(doc);
    if (!q) return String(doc.period_year);
    if (lang === "ar") return `${doc.period_year} · ${QUARTER_WORD.ar} ${QUARTER_AR[q - 1]}`;
    return `${doc.period_year} · ${q}. ${QUARTER_WORD[lang] || QUARTER_WORD.en}`;
  }

  if (!doc.period_month) return String(doc.period_year);
  return `${monthName(doc.period_month, lang)} ${doc.period_year}`;
}

// Readable name of an uploaded declaration: its type and period instead of the raw file name.
export function declarationName(doc, lang = "ar") {
  if (!doc || !doc.doc_type || doc.doc_type === "UNKNOWN") return doc?.file_name || "—";
  const short = (TYPE_META[doc.doc_type] || TYPE_META.UNKNOWN).short;
  return `${short} · ${periodLabel(doc, lang)}`;
}

const GEN_GROUP = { ar: "التوتال الأساسية", tr: "Temel Tutarlar", en: "Core amounts" };

export function groupTitle(group, lang = "ar") {
  if (!group) return "—";
  if (group === "GEN") return GEN_GROUP[lang] || GEN_GROUP.ar;
  const meta = DECLARATION_GROUPS[group];
  return meta ? meta[lang] || meta.en || group : group;
}

// Keep the form order of the declaration: groups appear as they were read.
export function groupFields(fields = []) {
  const out = [];
  const index = new Map();
  fields.forEach((field) => {
    const key = field.group || "GEN";
    if (!index.has(key)) {
      index.set(key, { key, fields: [] });
      out.push(index.get(key));
    }
    index.get(key).fields.push(field);
  });
  return out;
}