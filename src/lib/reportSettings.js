// Thresholds used by the reports. Stored in ReportSetting so an admin can edit them.
import { base44 } from "@/api/base44Client";

export const REPORT_SETTING_DEFAULTS = {
  devreden_growth_months: {
    value: 3,
    unit: "months",
    description_ar: "عدد الأشهر المتتالية لاعتبار رصيد KDV المُرحّل في تصاعد",
  },
  purchase_sales_red: {
    value: 2,
    unit: "ratio",
    description_ar: "نسبة المشتريات/المبيعات التي تُظهر إشارة حمراء",
  },
  max_corrections_per_year: {
    value: 3,
    unit: "count",
    description_ar: "الحد الأقصى لإقرارات التصحيح (Düzeltme) لكل شركة في السنة",
  },
  min_wage_share_flag: {
    value: 70,
    unit: "percent",
    description_ar: "نسبة الموظفين عند الحد الأدنى للأجر التي تُظهر تنبيهاً",
  },
  reconcile_tolerance_pct: {
    value: 2,
    unit: "percent",
    description_ar: "نسبة التفاوت المقبولة في مطابقة إقفال السنة",
  },
  sgk_reconcile_tolerance_tl: {
    value: 1,
    unit: "ratio",
    description_ar: "التفاوت المسموح (TL) في مطابقة S01 بين حصص الموظفين وإجمالي SGK",
  },
  mizan_recon_tolerance_tl: {
    value: 1,
    unit: "ratio",
    description_ar: "التفاوت المسموح (TL) في مطابقة الميزان مع الإقرارات",
  },
  mizan_kasa_aktif_pct: {
    value: 5,
    unit: "percent",
    description_ar: "نسبة الصندوق (100) من الأصول التي تُظهر تنبيه عادت/كسب مستتر",
  },
  mizan_gider_pesin_pct: {
    value: 20,
    unit: "percent",
    description_ar: "نسبة المصروفات المدفوعة مقدماً (180/280) من الأصول التي تُظهر تنبيهاً",
  },
  mizan_ortak_borc_carpan: {
    value: 3,
    unit: "ratio",
    description_ar: "مضاعف حقوق الملكية الذي يُظهر تنبيه رأس المال المستتر (331)",
  },
  mizan_avans_aktif_pct: {
    value: 5,
    unit: "percent",
    description_ar: "نسبة السلف المأخوذة (340) من الأصول التي تُظهر تنبيهاً",
  },
};

export const REPORT_SETTING_ORDER = Object.keys(REPORT_SETTING_DEFAULTS);

// Values by key, falling back to the documented defaults.
export async function fetchReportSettings() {
  const page = await base44.entities.ReportSetting
    .filter({}, { limit: 100 })
    .catch(() => ({ items: [] }));
  const map = {};
  REPORT_SETTING_ORDER.forEach((key) => {
    map[key] = REPORT_SETTING_DEFAULTS[key].value;
  });
  (page.items || []).forEach((row) => {
    if (row.key) map[row.key] = Number(row.value);
  });
  return map;
}

export async function listReportSettings() {
  const page = await base44.entities.ReportSetting
    .filter({}, { limit: 100 })
    .catch(() => ({ items: [] }));
  return page.items || [];
}

// Creates the rows that are missing so the admin page always has something to edit.
export async function ensureReportSettings() {
  const existing = await listReportSettings();
  const known = new Set(existing.map((r) => r.key));
  const missing = REPORT_SETTING_ORDER.filter((key) => !known.has(key)).map((key) => ({
    key,
    value: REPORT_SETTING_DEFAULTS[key].value,
    unit: REPORT_SETTING_DEFAULTS[key].unit,
    description_ar: REPORT_SETTING_DEFAULTS[key].description_ar,
  }));
  if (missing.length) await base44.entities.ReportSetting.bulkCreate(missing);
  return listReportSettings();
}