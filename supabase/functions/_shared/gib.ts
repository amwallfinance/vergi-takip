// GİB accrual slip (MALİYE BAKANLIĞI "TAHAKKUK FİŞİ"): it proves the amount due
// and its due date. It is NOT a payment receipt. The AI only copies what is
// printed; every conversion below (dates, codes, totals) is deterministic code.
import { toAmount } from './sgk.ts';

export type GibBox = {
  code: string;
  label: string;
  group: string;
  value_type?: 'number' | 'text' | 'boolean';
  computed?: boolean;
};

export const GIB_FIELDS: GibBox[] = [
  { code: 'GIB.TAHK_NO', label: 'Tahakkuk Fişi No', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.VDK_KODU', label: 'Vergi Dairesi Kodu', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.VDK', label: 'Vergi Dairesi', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.VKN', label: 'Vergi Kimlik No', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.UNVAN', label: 'Ünvan / Ad Soyad', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.ANA_KOD', label: 'Ana Vergi Kodu', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.ANA_ADI', label: 'Ana Vergi Adı', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.BEYAN_TARIHI', label: 'Beyanname Kabul Tarihi', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.DONEM_BAS', label: 'Dönem Başlangıcı (AA/YYYY)', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.DONEM_BIT', label: 'Dönem Bitişi (AA/YYYY)', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.DUZENLEME', label: 'Düzenleme Tarihi', group: 'GIB.BASLIK', value_type: 'text' },
  { code: 'GIB.TOPLAM', label: 'Toplam Ödenecek', group: 'GIB.TOPLAM' }
];

// Tax table columns, exactly in the printed left-to-right order.
export const GIB_COLUMNS = [
  { code: 'kod', label: 'Vergi Kodu' },
  { code: 'tur', label: 'Tür' },
  { code: 'matrah', label: 'Matrah' },
  { code: 'oran', label: 'Oran (%)' },
  { code: 'tahakkuk_eden', label: 'Tahakkuk Eden' },
  { code: 'mahsup_edilen', label: 'Mahsup Edilen' },
  { code: 'odenecek', label: 'Ödenecek' },
  { code: 'vade', label: 'Vade' }
];

export const GIB_LINE_NOTES = [
  'The document is a Ministry of Finance (GİB) accrual slip. It proves the amount due and its due date; it is NOT a payment receipt. Never read a payment date or a "tahsil edilen" amount.',
  'Tahakkuk fişi no is printed at the top right, e.g. 2026082601MgO0000101.',
  'Dönem is printed as two months, e.g. "07/2026-07/2026" or "04/2026-06/2026": GIB.DONEM_BAS is the first, GIB.DONEM_BIT the second, each copied as printed.',
  'Ana vergi kodu and ana vergi adı are printed together, e.g. "0015 GERÇEK USULDE KATMA DEĞER VERGİSİ": GIB.ANA_KOD = 0015 and GIB.ANA_ADI = the rest of the text.',
  'The tax table is part of the document. Return one lines entry per printed tax row, in the printed order. Never return the header row or a total row as a line.',
  'Each line has these values, mapped strictly by column position from left to right:',
  ...GIB_COLUMNS.map((column) => `${column.code} = ${column.label}`),
  'kod is a four digit tax code printed with leading zeros (0015, 0003, 0033, 1046, 1047, 1048). Copy all four digits.',
  'tur is the short printed label (KDV, STPJ, KGV, 5035, TDMG, DVER). Copy it exactly as printed.',
  'vade is printed as DD/MM/YYYY. Copy the date as printed.',
  'A blank cell: return "". Never carry a figure from the row above.'
];

// ---- deterministic post-processing -----------------------------------------
const digits = (value: unknown) => String(value ?? '').replace(/\D/g, '');

// The short type of a row: the printed label, else the tax code table.
export const GIB_TUR_BY_KOD: Record<string, string> = {
  '0015': 'KDV',
  '0003': 'STPJ',
  '0033': 'KGV',
  '1046': 'TDMG',
  '1047': 'DVER',
  '1048': 'DAMGA',
  '5035': 'DAMGA'
};

export const GIB_TUR_SET = ['KDV', 'STPJ', 'KGV', 'TDMG', 'DVER', 'DAMGA', '5035'];

export function turOf(kod: unknown, tur: unknown): string {
  const printed = String(tur ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (GIB_TUR_SET.includes(printed)) return printed;
  return GIB_TUR_BY_KOD[digits(kod).padStart(4, '0')] || printed || '';
}

// The stamp duty of the declaration itself (1048 / 5035 law).
export const isDamgaRow = (row: { kod?: string; tur?: string }) =>
  row.tur === 'DAMGA' || row.tur === '5035' || digits(row.kod).padStart(4, '0') === '1048';

// dd.mm.yyyy / dd/mm/yyyy / yyyy-mm-dd -> ISO date.
export function dmyToIso(raw: unknown): string {
  const text = String(raw ?? '').trim();
  if (!text) return '';
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return text;
  const parts = digits(text);
  if (parts.length !== 8) return '';
  const day = parts.slice(0, 2);
  const month = parts.slice(2, 4);
  const year = parts.slice(4);
  if (Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) return '';
  return `${year}-${month}-${day}`;
}

// "07/2026" printed in the period column ("04/2026-06/2026" -> the end month).
export function periodFromDonem(raw: unknown): { year: number | null; month: number | null } {
  const text = String(raw ?? '');
  const all = [...text.matchAll(/(\d{1,2})\s*[\/.\-]\s*(\d{4})/g)];
  const match = all[all.length - 1];
  if (!match) return { year: null, month: null };
  const month = Number(match[1]);
  const year = Number(match[2]);
  if (year < 2000 || month < 1 || month > 12) return { year: null, month: null };
  return { year, month };
}

export function normalizeGibValues(values: any[]) {
  const read = new Map<string, string>();
  for (const item of Array.isArray(values) ? values : []) {
    const code = String(item?.code || '').trim().toLowerCase();
    if (code) read.set(code, String(item?.value ?? '').trim());
  }

  return GIB_COLUMNS.map((column) => {
    const raw = read.get(column.code) ?? '';
    let value = raw;
    if (column.code === 'kod') {
      const code = digits(raw);
      value = code ? code.padStart(4, '0') : '';
    } else if (column.code === 'vade') {
      value = dmyToIso(raw);
    }
    return { code: column.code, label: column.label, value };
  });
}

export function gibLineRows(lines: any[]) {
  return (lines || [])
    .filter((line) => line?.line_type !== 'employee')
    .map((line) => {
      const map = new Map((line.values || []).map((v: any) => [v.code, v.value]));
      const kod = digits(map.get('kod')).padStart(4, '0');
      const tur = turOf(kod, map.get('tur'));
      return {
        kod,
        tur,
        matrah: toAmount(map.get('matrah')),
        oran: toAmount(map.get('oran')),
        tahakkukEden: toAmount(map.get('tahakkuk_eden')),
        mahsupEdilen: toAmount(map.get('mahsup_edilen')),
        odenecek: toAmount(map.get('odenecek')),
        vade: String(map.get('vade') || '')
      };
    })
    .filter((row) => row.kod || row.tur);
}