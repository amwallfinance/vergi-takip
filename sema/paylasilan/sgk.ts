// SGK documents: the insured service list (SİGORTALI HİZMET LİSTESİ) and the
// premium accrual slip (TAHAKKUK FİŞİ). The AI only copies what is printed;
// every conversion below (dates, codes, totals) is deterministic code.

export type SgkBox = {
  code: string;
  label: string;
  group: string;
  value_type?: 'number' | 'text' | 'boolean';
  computed?: boolean;
};

// ---- SİGORTALI HİZMET LİSTESİ ------------------------------------------------
export const HIZMET_FIELDS: SgkBox[] = [
  { code: 'HZM.SICIL', label: 'İşyeri Sicil No', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.UNVAN', label: 'İşyeri Ünvanı', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.SGM', label: 'SGM', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.DONEM', label: 'Dönem (Yıl - Ay)', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.BELGE_CESIDI', label: 'Belge Çeşidi', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.MAHIYET', label: 'Mahiyet (ASIL / EK / İPTAL)', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.KANUN', label: 'Kanun', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.ONAY', label: 'Onay Tarihi', group: 'HZM.BASLIK', value_type: 'text' },
  { code: 'HZM.KISI', label: 'Sigortalı Sayısı (hesaplanan)', group: 'HZM.TOPLAM', value_type: 'number', computed: true },
  { code: 'HZM.GUN', label: 'Toplam Gün (hesaplanan)', group: 'HZM.TOPLAM', value_type: 'number', computed: true },
  { code: 'HZM.PEK', label: 'Toplam PEK (hesaplanan)', group: 'HZM.TOPLAM', value_type: 'number', computed: true }
];

// Employee table columns, exactly in the printed left-to-right order.
export const HIZMET_COLUMNS = [
  { code: 'sno', label: 'S.No' },
  { code: 'tckn', label: 'S.Güvenlik No' },
  { code: 'ad', label: 'Adı' },
  { code: 'soyad', label: 'Soyadı' },
  { code: 'ilk_soyad', label: 'İlk Soyadı' },
  { code: 'ucret', label: 'Ücret' },
  { code: 'ikramiye', label: 'İkramiye' },
  { code: 'gun', label: 'Gün' },
  { code: 'ucg', label: 'Uzaktan Çalışma Günü' },
  { code: 'eksik_gun', label: 'Eksik Gün' },
  { code: 'giris_gunu', label: 'Giriş Günü (Ggün)' },
  { code: 'cikis_gunu', label: 'Çıkış Günü (Çgün)' },
  { code: 'isten_cikis_nedeni', label: 'İşten Çıkış Nedeni (İÇN)' },
  { code: 'eksik_gun_nedeni', label: 'Eksik Gün Nedeni (EGN)' },
  { code: 'meslek_kodu', label: 'Meslek Kodu' }
];

export const SICIL_NOTE =
  'The workplace registry number (İşyeri Sicil No) is printed as three parts joined by "-" and "/", e.g. 270200909158118503437-50/000. Copy the whole number as one string, including every separator; when it is broken across two lines, join it into one value.';

export const HIZMET_LINE_NOTES = [
  SICIL_NOTE,
  'The employee table is part of the document. Return one lines entry per printed employee row, in the printed order. Never return the header row or a total row as a line.',
  'Each line has these 16 values, mapped strictly by column position from left to right:',
  ...HIZMET_COLUMNS.map((column) => `${column.code} = ${column.label}`),
  'Many of the small number columns are printed as 0 or left empty. Map by position, never by guessing what a number means.',
  'Ggün and Çgün are printed as DDMM (e.g. "2708" is 27 August, "1008" is 10 August). Copy the four digits as printed.',
  'A printed "0" in Ggün, Çgün, İÇN or EGN means the box is empty: return "".',
  'EGN is a short code: return the digits as printed (e.g. "6"), code pads it to two digits.',
  'Ücret and İkramiye are TL amounts in the Turkish format, e.g. 22.104,00.'
];

// ---- TAHAKKUK FİŞİ -----------------------------------------------------------
export const TAHAKKUK_FIELDS: SgkBox[] = [
  { code: 'SGK.SICIL', label: 'Sicil No', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.UNVAN', label: 'Ünvan', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.DONEM', label: 'Ait Olduğu Yıl / Ay', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.BELGE_KABUL', label: 'Belge Kabul Tarihi', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.BELGE_TURU', label: 'Belge Türü', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.KANUN', label: 'Kanun', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.MAHIYET', label: 'Mahiyet (ASIL / EK / İPTAL)', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.FIS_NO', label: 'Fiş No', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.SIRA_NO', label: 'Sıra No', group: 'SGK.BASLIK', value_type: 'text' },
  { code: 'SGK.KV.PEK', label: 'Kısa Vadeli - PEK', group: 'SGK.PRIM' },
  { code: 'SGK.KV.ORAN', label: 'Kısa Vadeli - Oran (%)', group: 'SGK.PRIM' },
  { code: 'SGK.KV.PRIM', label: 'Kısa Vadeli - Prim', group: 'SGK.PRIM' },
  { code: 'SGK.MYO.PEK', label: 'Malüllük Yaşlılık ve Ölüm - PEK', group: 'SGK.PRIM' },
  { code: 'SGK.MYO.ORAN', label: 'Malüllük Yaşlılık ve Ölüm - Oran (%)', group: 'SGK.PRIM' },
  { code: 'SGK.MYO.PRIM', label: 'Malüllük Yaşlılık ve Ölüm - Prim', group: 'SGK.PRIM' },
  { code: 'SGK.GSS.PEK', label: 'Genel Sağlık - PEK', group: 'SGK.PRIM' },
  { code: 'SGK.GSS.ORAN', label: 'Genel Sağlık - Oran (%)', group: 'SGK.PRIM' },
  { code: 'SGK.GSS.PRIM', label: 'Genel Sağlık - Prim', group: 'SGK.PRIM' },
  { code: 'SGK.ISSIZLIK.PEK', label: 'İşsizlik - PEK', group: 'SGK.PRIM' },
  { code: 'SGK.ISSIZLIK.ORAN', label: 'İşsizlik - Oran (%)', group: 'SGK.PRIM' },
  { code: 'SGK.ISSIZLIK.PRIM', label: 'İşsizlik - Prim', group: 'SGK.PRIM' },
  { code: 'SGK.TOPLAM_PRIM', label: 'Toplam Prim', group: 'SGK.TOPLAM' },
  { code: 'SGK.IND_KANUN', label: 'Prim İndirimi - Kanun', group: 'SGK.TOPLAM', value_type: 'text' },
  { code: 'SGK.IND_ORAN', label: 'Prim İndirimi - Oran (%)', group: 'SGK.TOPLAM' },
  { code: 'SGK.IND_TUTAR', label: 'Prim İndirimi - Tutar', group: 'SGK.TOPLAM' },
  { code: 'SGK.NET_PRIM', label: 'Net Prim', group: 'SGK.TOPLAM' },
  { code: 'SGK.ISSIZLIK_TUTARI', label: 'İşsizlik Tutarı', group: 'SGK.TOPLAM' },
  { code: 'SGK.ODENECEK', label: 'Ödenecek Net Tutar', group: 'SGK.TOPLAM' },
  { code: 'SGK.KISI_SAYISI', label: 'Kişi Sayısı', group: 'SGK.TOPLAM' },
  { code: 'SGK.GUN_SAYISI', label: 'Gün Sayısı', group: 'SGK.TOPLAM' }
];

export const TAHAKKUK_NOTES = [
  SICIL_NOTE,
  'The four premium lines are KISA VADELİ, MALÜLLÜK YAŞLILIK VE ÖLÜM, GENEL SAĞLIK and İŞSİZLİK. Read each one\'s PEK, oran and prim.',
  'The line "... SAYILI KANUNDAN DOĞAN PRİM İNDİRİMİ %2" gives the reduction: SGK.IND_KANUN is the law number printed in that line, SGK.IND_ORAN the printed percent, SGK.IND_TUTAR the amount.',
  '"Belge türü:01/05510" carries two values: SGK.BELGE_TURU = 01, SGK.KANUN = 05510.',
  'SGK.MAHIYET is ASIL, EK or İPTAL, exactly as printed.'
];

// ---- deterministic post-processing -----------------------------------------
const digits = (value: unknown) => String(value ?? '').replace(/\D/g, '');

// "2708" printed in the period month -> 2026-08-27 (an ISO date).
export function ddmmToDate(raw: unknown, year: number, month: number): string {
  const text = digits(raw);
  if (text.length < 3 || !year || !month) return '';
  const day = Number(text.slice(0, text.length - 2));
  if (!day || day > 31) return '';
  const mm = String(month).padStart(2, '0');
  return `${year}-${mm}-${String(day).padStart(2, '0')}`;
}

export function normalizeHizmetValues(values: any[], year: number, month: number) {
  const read = new Map<string, string>();
  for (const item of Array.isArray(values) ? values : []) {
    const code = String(item?.code || '').trim().toLowerCase();
    if (code) read.set(code, String(item?.value ?? '').trim());
  }

  return HIZMET_COLUMNS.map((column) => {
    const raw = read.get(column.code) ?? '';
    let value = raw;
    if (column.code === 'giris_gunu' || column.code === 'cikis_gunu') {
      value = raw && raw !== '0' ? ddmmToDate(raw, year, month) : '';
    } else if (column.code === 'isten_cikis_nedeni' || column.code === 'eksik_gun_nedeni') {
      const code = digits(raw);
      value = code && code !== '0' ? code.padStart(2, '0') : '';
    } else if (column.code === 'tckn') {
      value = digits(raw);
    }
    return { code: column.code, label: column.label, value };
  });
}

export function hizmetTotals(lines: any[]) {
  let kisi = 0;
  let gun = 0;
  let pek = 0;
  for (const line of lines) {
    const map = new Map((line.values || []).map((v: any) => [v.code, v.value]));
    const tckn = String(map.get('tckn') || '');
    const days = toAmount(map.get('gun'));
    const pay = toAmount(map.get('ucret')) + toAmount(map.get('ikramiye'));
    if (tckn) kisi += 1;
    gun += days;
    pek += pay;
  }
  return { kisi, gun, pek: Math.round(pek * 100) / 100 };
}

export function toAmount(value: unknown): number {
  const text = String(value ?? '').trim();
  if (!text) return 0;
  const cleaned = text.replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma > lastDot) normalized = cleaned.replace(/\./g, '').replace(',', '.');
  else normalized = cleaned.replace(/,/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

// company + workplace + period + document kind + law + mahiyet
export function sgkPeriodKey(parts: {
  company?: string;
  sicil?: string;
  year?: number | null;
  month?: number | null;
  belge?: string;
  kanun?: string;
  mahiyet?: string;
}): string {
  const clean = (value: unknown) =>
    String(value ?? '')
      .trim()
      .toUpperCase()
      .replace(/İ/g, 'I')
      .replace(/Ş/g, 'S')
      .replace(/Ğ/g, 'G')
      .replace(/Ü/g, 'U')
      .replace(/Ö/g, 'O')
      .replace(/Ç/g, 'C')
      .replace(/\s+/g, '');
  const period = parts.year ? `${parts.year}-${String(parts.month || 0).padStart(2, '0')}` : '';
  return [
    clean(parts.company),
    clean(parts.sicil),
    period,
    clean(parts.belge),
    clean(parts.kanun),
    clean(parts.mahiyet)
  ].join('|');
}

// "Yıl - Ay" / "2026/08" printed in the header, when the classifier could not read it.
export function periodFromText(raw: unknown): { year: number | null; month: number | null } {
  const text = String(raw ?? '');
  const match = text.match(/(\d{4})\s*[\/.\-\s]\s*(\d{1,2})/);
  if (!match) return { year: null, month: null };
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2000 || month < 1 || month > 12) return { year: null, month: null };
  return { year, month };
}