// Mizan (Tek Düzen Hesap Planı trial balance): reading rules and column codes.
// The AI only copies the printed table; account levels, totals and every check
// are calculated in deterministic code.
import { toNumber, cleanText } from './parsing.ts';

export type MizanBox = {
  code: string;
  label: string;
  group: string;
  value_type?: 'number' | 'text' | 'boolean';
  computed?: boolean;
};

export const MIZAN_FIELDS: MizanBox[] = [
  { code: 'MZN.DONEM', label: 'Mizan Dönemi (AA/YYYY)', group: 'GEN', value_type: 'text' },
  { code: 'MZN.TUR', label: 'Mizan Türü (Kümülatif / Aylık)', group: 'GEN', value_type: 'text' },
  { code: 'MZN.VKN', label: 'Vergi Kimlik No', group: 'GEN', value_type: 'text' },
  { code: 'MZN.UNVAN', label: 'Ünvan / Ad Soyad', group: 'GEN', value_type: 'text' },
  { code: 'MZN.HESAP_SAYISI', label: 'Hesap Satırı Sayısı', group: 'MZN.TOPLAM', computed: true },
  { code: 'MZN.BORC', label: 'Borç Toplamı', group: 'MZN.TOPLAM', computed: true },
  { code: 'MZN.ALACAK', label: 'Alacak Toplamı', group: 'MZN.TOPLAM', computed: true }
];

// Table columns, exactly in the printed left-to-right order.
export const MIZAN_COLUMNS = [
  { code: 'hesap_kodu', label: 'Hesap Kodu' },
  { code: 'hesap_adi', label: 'Hesap Adı' },
  { code: 'borc', label: 'Borç' },
  { code: 'alacak', label: 'Alacak' },
  { code: 'borc_bakiye', label: 'Borç Bakiye' },
  { code: 'alacak_bakiye', label: 'Alacak Bakiye' }
];

export const MIZAN_LINE_NOTES = [
  'A mizan is a table: one printed row per account, in account code order.',
  'Fill the rows array with one entry per printed account row. values holds the codes hesap_kodu, hesap_adi, borc, alacak, borc_bakiye, alacak_bakiye in that order.',
  'Copy hesap_kodu exactly as printed, keeping its dots (391, 391.01, 391.01.001). Never add or remove a level.',
  'Copy each amount as printed with the Turkish number format (1.234.567,89). A blank cell stays "". Never compute, never carry a figure from the row above.',
  'Skip the header row and any total / "TOPLAM" row: only account rows are returned.',
  'A mizan printed for two periods (previous / current) returns the CURRENT period columns only.'
];

// Schema of the table, used both for a PDF read and for a spreadsheet extract.
export function mizanSchema() {
  const columns: Record<string, any> = {};
  MIZAN_COLUMNS.forEach((column) => {
    columns[column.code] = {
      anyOf: [{ type: 'string' }, { type: 'number' }],
      description: `${column.label} of the account row, exactly as printed (a spreadsheet may return it as a number)`
    };
  });
  return {
    type: 'object',
    properties: {
      rows: {
        type: 'array',
        description: 'One entry per printed account row, in printed order',
        items: {
          type: 'object',
          properties: {
            hesap_kodu: columns.hesap_kodu,
            hesap_adi: columns.hesap_adi,
            borc: columns.borc,
            alacak: columns.alacak,
            borc_bakiye: columns.borc_bakiye,
            alacak_bakiye: columns.alacak_bakiye
          },
          required: ['hesap_kodu']
        }
      },
      donem: { type: 'string', description: 'The printed period, e.g. 08/2026' },
      unvan: { type: 'string', description: 'The taxpayer title printed on the mizan' },
      vkn: { type: 'string', description: 'The 10 or 11 digit tax number printed on the mizan' },
      confidence: { type: 'number' },
      notes: { type: 'string' }
    },
    required: ['rows']
  };
}

export function mizanPrompt(): string {
  return [
    'You are a data entry operator reading a Turkish mizan (Tek Düzen Hesap Planı trial balance). You only COPY what is printed. You never calculate.',
    '',
    ...MIZAN_LINE_NOTES.map((note) => `- ${note}`),
    '',
    'Also read:',
    '- donem: the period printed in the mizan header, e.g. "08/2026" or "2026/08".',
    '- unvan: the taxpayer title in the header.',
    '- vkn: the tax number (VKN / TCKN) in the header, digits only.',
    '- confidence: 0-1 for the whole reading, notes: a short Turkish note when something is unreadable, else "".'
  ].join('\n');
}

// Digits only, dots kept: "391.01.001" stays as printed.
export function normalizeAccountCode(value: unknown): string {
  const text = cleanText(value) || String(value ?? '');
  return text.replace(/\s+/g, '').replace(/[^0-9.]/g, '');
}

// Schema of one row, used by the spreadsheet extractor: its columns are mapped by
// their header names (hesapkodu / hesap adi / borç ...), so the property names
// carry no underscore, and every amount stays the printed text.
export function mizanRowSchema() {
  return {
    type: 'object',
    properties: {
      hesapkodu: { type: 'string', description: 'Hesap Kodu' },
      hesapadi: { type: 'string', description: 'Hesap Adı' },
      borc: { type: 'string', description: 'Borç' },
      alacak: { type: 'string', description: 'Alacak' },
      borcbakiye: { type: 'string', description: 'Borç Bakiye' },
      alacakbakiye: { type: 'string', description: 'Alacak Bakiye' }
    },
    required: ['hesapkodu']
  };
}

export function normalizeMizanRow(row: any) {
  return {
    code: normalizeAccountCode(row?.hesap_kodu ?? row?.hesapkodu ?? row?.code ?? row?.account),
    name: cleanText(row?.hesap_adi ?? row?.hesapadi ?? row?.name) || String(row?.hesap_adi ?? row?.hesapadi ?? ''),
    borc: toNumber(row?.borc),
    alacak: toNumber(row?.alacak),
    borcBakiye: toNumber(row?.borc_bakiye ?? row?.borcbakiye ?? row?.borcBakiye),
    alacakBakiye: toNumber(row?.alacak_bakiye ?? row?.alacakbakiye ?? row?.alacakBakiye)
  };
}

// One DocumentLine: the six printed columns as code/value pairs.
export function mizanValues(row: any) {
  const normalized = normalizeMizanRow(row);
  return [
    { code: 'hesap_kodu', value: normalized.code },
    { code: 'hesap_adi', value: normalized.name },
    { code: 'borc', value: trAmount(normalized.borc) },
    { code: 'alacak', value: trAmount(normalized.alacak) },
    { code: 'borc_bakiye', value: trAmount(normalized.borcBakiye) },
    { code: 'alacak_bakiye', value: trAmount(normalized.alacakBakiye) }
  ];
}

export function trAmount(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '';
  return value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// The period printed on a mizan header: 08/2026, 2026/08 or 31.08.2026.
export function mizanPeriod(raw: unknown): { year: number | null; month: number | null } {
  const text = String(raw ?? '');
  const ym = text.match(/(\d{4})\s*[\/.\-\s]\s*(\d{1,2})/);
  if (ym) {
    const year = Number(ym[1]);
    const month = Number(ym[2]);
    if (year >= 2000 && month >= 1 && month <= 12) return { year, month };
  }
  const my = text.match(/(\d{1,2})\s*[\/.\-\s]\s*(\d{4})/);
  if (my) {
    const month = Number(my[1]);
    const year = Number(my[2]);
    if (year >= 2000 && month >= 1 && month <= 12) return { year, month };
  }
  return { year: null, month: null };
}

// Kümülatif (January..month, the default) or a single month.
export function mizanBasisOf(raw: unknown): 'cumulative' | 'monthly' {
  const text = String(raw ?? '').toLowerCase();
  if (/k[uü]m[uü]latif|cumulative|ocak/.test(text)) return 'cumulative';
  if (/ayl[iı]k|monthly/.test(text)) return 'monthly';
  return 'cumulative';
}

export function isSpreadsheet(fileName: string, mime: string): boolean {
  const name = String(fileName || '').toLowerCase();
  const type = String(mime || '').toLowerCase();
  return (
    name.endsWith('.csv') ||
    name.endsWith('.xlsx') ||
    name.endsWith('.xls') ||
    type.includes('csv') ||
    type.includes('spreadsheet') ||
    type.includes('excel')
  );
}