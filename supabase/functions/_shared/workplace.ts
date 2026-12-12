// SGK workplace registry numbers (İşyeri Sicil No). An SGK service list and an
// SGK accrual slip carry no VKN: the workplace registry number is what ties them
// to a company. Only the digits are ever compared, never the printed format.

export const SICIL_LENGTH = 26;

// "270200909158118503437-50/000" -> "27020090915811850343750000".
// A number broken across two lines of the PDF arrives with a space or newline
// inside it; every non-digit is dropped, so the parts are joined automatically.
export function sicilDigits(raw: unknown): string {
  return String(raw ?? '').replace(/\D/g, '');
}

export function isSicil(value: unknown): boolean {
  return sicilDigits(value).length === SICIL_LENGTH;
}

// Words that carry no identity in a Turkish company title: two titles are the
// same workplace when what is left after these words is the same.
const LEGAL_WORDS = new Set([
  'LTD',
  'STI',
  'LIMITED',
  'ANONIM',
  'SIRKETI',
  'SIRKET',
  'TICARET',
  'TIC',
  'SANAYI',
  'SAN',
  'HIZMETLERI',
  'HIZMET',
  'TAAHHUT',
  'VE',
  'AS',
  'A.S',
  'INS',
  'INSAAT',
  'PAZARLAMA',
  'DIS'
]);

// Turkish characters, case and legal suffixes removed: "AMWALL HİZMETLERİ A.Ş."
// and "Amwall Hizmet Ltd. Şti." both become "AMWALL".
export function unvanKey(raw: unknown): string {
  const text = String(raw ?? '')
    .toLocaleUpperCase('tr-TR')
    .replace(/[İI]/g, 'I')
    .replace(/Ş/g, 'S')
    .replace(/Ğ/g, 'G')
    .replace(/Ü/g, 'U')
    .replace(/Ö/g, 'O')
    .replace(/Ç/g, 'C')
    .replace(/Â/g, 'A')
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => !LEGAL_WORDS.has(word));
  return text.join(' ');
}

export function unvanMatches(a: unknown, b: unknown): boolean {
  const left = unvanKey(a);
  const right = unvanKey(b);
  if (!left || !right) return false;
  return left === right || left.includes(right) || right.includes(left);
}

export type WorkplaceLike = {
  id: string;
  company_id: string;
  sicil_no_digits: string;
  unvan?: string;
  active?: boolean;
};

// (a) exact workplace registry number -> the company of that workplace.
export function matchWorkplace(workplaces: WorkplaceLike[], sicil: unknown): WorkplaceLike | null {
  const digits = sicilDigits(sicil);
  if (!digits) return null;
  return (workplaces || []).find((item) => sicilDigits(item.sicil_no_digits) === digits) || null;
}

// (b) no registry number on record -> the printed workplace title decides.
export function proposeCompany(companies: any[], unvan: unknown): any | null {
  const key = unvanKey(unvan);
  if (!key) return null;
  const list = companies || [];
  const exact = list.find((company) => unvanKey(company.name) === key);
  if (exact) return exact;
  return list.find((company) => unvanMatches(company.name, unvan)) || null;
}