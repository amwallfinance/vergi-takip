// POS report: the monthly card sales one bank reported for one merchant
// (Dijital Vergi Dairesi "POS Bilgileri" printout, or the bank's POS statement).
// The AI only copies the printed figures; every conversion is deterministic code.
// A company can have one report per bank for the same month.

export type PosBox = {
  code: string;
  label: string;
  group: string;
  value_type?: 'number' | 'text' | 'boolean';
};

export const POS_FIELDS: PosBox[] = [
  { code: 'POS.VKN', label: 'Vergi Kimlik No (VKN)', group: 'POS.BASLIK', value_type: 'text' },
  { code: 'POS.UNVAN', label: 'Ünvan / Ad Soyad', group: 'POS.BASLIK', value_type: 'text' },
  { code: 'POS.DONEM', label: 'Dönem (AA/YYYY)', group: 'POS.BASLIK', value_type: 'text' },
  { code: 'POS.BANKA', label: 'Banka', group: 'POS.BASLIK', value_type: 'text' },
  { code: 'POS.UYE_ISYERI_NO', label: 'Üye İşyeri No', group: 'POS.BASLIK', value_type: 'text' },
  { code: 'POS.TOPLAM', label: 'Toplam Kart Satışı (KDV Dahil)', group: 'POS.TOPLAM' }
];

const MONTHS_TR = [
  'ocak',
  'şubat',
  'mart',
  'nisan',
  'mayıs',
  'haziran',
  'temmuz',
  'ağustos',
  'eylül',
  'ekim',
  'kasım',
  'aralık'
];

// "09/2026", "2026-09" or "Eylül 2026" -> { year, month }. Deterministic.
export function posPeriod(raw: unknown): { year: number | null; month: number | null } {
  const text = String(raw ?? '').toLocaleLowerCase('tr-TR');
  const valid = (year: number, month: number) =>
    year >= 2000 && month >= 1 && month <= 12 ? { year, month } : { year: null, month: null };

  const direct = [...text.matchAll(/(\d{1,2})\s*[\/.\-]\s*(\d{4})/g)].pop();
  if (direct) return valid(Number(direct[2]), Number(direct[1]));

  const reverse = text.match(/(\d{4})\s*[\/.\-]\s*(\d{1,2})/);
  if (reverse) return valid(Number(reverse[1]), Number(reverse[2]));

  // Month names are matched without their Turkish diacritics ("Eylul" = "Eylül").
  const plain = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ı/g, 'i');
  const yearMatch = text.match(/(\d{4})/);
  const flat = plain(text);
  const nameIndex = MONTHS_TR.findIndex((name) => flat.includes(plain(name)));
  if (yearMatch && nameIndex >= 0) return valid(Number(yearMatch[1]), nameIndex + 1);

  return { year: null, month: null };
}

export const POS_NOTES = [
  'The document is a monthly POS / card sales report: the card collections one bank made for the merchant in one month.',
  'POS.VKN is the 10 digit taxpayer number of the merchant (not of the bank). POS.UNVAN is the merchant title printed next to it.',
  'POS.DONEM is the month the report covers, printed like "09/2026" or "Eylül 2026". Copy it as printed; never use the report or print date.',
  'POS.BANKA is the bank name printed on the report or the statement header (e.g. "Ziraat Bankası", "Garanti BBVA").',
  'POS.UYE_ISYERI_NO is the member merchant number of that bank, digits only as printed.',
  'POS.TOPLAM is the printed total of card sales for the month, VAT included. Copy the printed grand total of the report. Never calculate it from rows, never take a single bank row as the total, and never subtract commissions or refunds.',
  'A report that covers several months: read the month whose total is printed as the report total, and copy that period.'
];