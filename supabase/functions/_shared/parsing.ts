// Shared parsing helpers for Turkish accounting documents.

export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  let s = String(value).trim().replace(/[₺$€\s]/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma > -1) {
    const decimals = s.length - lastComma - 1;
    s = decimals === 3 ? s.replace(/,/g, '') : s.replace(',', '.');
  }
  const n = Number(s.replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

export function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function cleanDate(value: unknown): string {
  const s = cleanText(value);
  if (!s) return '';
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const tr = s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/);
  if (tr) {
    const year = tr[3].length === 2 ? `20${tr[3]}` : tr[3];
    return `${year}-${tr[2].padStart(2, '0')}-${tr[1].padStart(2, '0')}`;
  }
  return '';
}

export function normalizeVkn(value: unknown): string {
  return String(value || '').replace(/\D/g, '');
}