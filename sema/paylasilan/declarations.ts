// Declaration types, their boxes and the prompts used to read them.
// Shared by the classification and extraction functions so both agree on codes.

import {
  KDV1_FIELDS,
  KDV2_FIELDS,
  MUHTASAR_FIELDS,
  DAMGA_FIELDS,
  GECICI_VERGI_FIELDS
} from './kdvDeclarations.ts';
import { KURUMLAR_BOXES, kurumlarNotes } from './kurumlar.ts';
import { HIZMET_FIELDS, TAHAKKUK_FIELDS, HIZMET_LINE_NOTES, TAHAKKUK_NOTES } from './sgk.ts';
import { GIB_FIELDS, GIB_LINE_NOTES } from './gib.ts';
import { POS_FIELDS, POS_NOTES } from './pos.ts';
import { MIZAN_FIELDS, MIZAN_LINE_NOTES } from './mizan.ts';

export type DeclBox = {
  code: string;
  label: string;
  group: string;
  value_type?: 'number' | 'text' | 'boolean';
  // Calculated by code from the table rows, never read from the page.
  computed?: boolean;
};

export const DOC_TYPES = [
  'KDV1',
  'KDV2',
  'MUHSGK',
  'KURUM_GECICI',
  'GELIR_GECICI',
  'KURUMLAR',
  'GELIR',
  'DAMGA',
  'TAHAKKUK',
  'MAKBUZ',
  'SGK_HIZMET',
  'SGK_TAHAKKUK',
  'GIB_TAHAKKUK',
  'POS_REPORT',
  'MIZAN',
  'UNKNOWN'
] as const;

export type DocType = (typeof DOC_TYPES)[number];

export const TYPE_LABELS: Record<string, string> = {
  KDV1: 'KDV 1 Beyannamesi (Katma Değer Vergisi, Gerçek Usulde)',
  KDV2: 'KDV 2 Beyannamesi (Sorumlu Sıfatıyla)',
  MUHSGK: 'Muhtasar ve Prim Hizmet Beyannamesi',
  KURUM_GECICI: 'Kurum Geçici Vergi Beyannamesi',
  GELIR_GECICI: 'Gelir Geçici Vergi Beyannamesi',
  KURUMLAR: 'Kurumlar Vergisi Beyannamesi',
  GELIR: 'Yıllık Gelir Vergisi Beyannamesi',
  DAMGA: 'Damga Vergisi Beyannamesi',
  TAHAKKUK: 'Tahakkuk Fişi',
  MAKBUZ: 'Vergi Tahsil Makbuzu',
  SGK_HIZMET: 'Sigortalı Hizmet Listesi',
  SGK_TAHAKKUK: 'SGK Tahakkuk Fişi',
  GIB_TAHAKKUK: 'GİB Tahakkuk Fişi (Maliye Bakanlığı)',
  POS_REPORT: 'POS Bilgileri / Aylık Kart Satışı Raporu',
  MIZAN: 'Mizan (Tek Düzen Hesap Planı)',
  UNKNOWN: 'Bilinmeyen belge'
};

const GENERIC_FIELDS: Record<string, DeclBox[]> = {
  GELIR: [
    { code: 'GELIR.MATRAH', label: 'Vergiye Tabi Gelir (Matrah)', group: 'GEN' },
    { code: 'GELIR.HESAPLANAN', label: 'Hesaplanan Gelir Vergisi', group: 'GEN' },
    { code: 'GELIR.MAHSUP', label: 'Mahsup Edilen Vergi', group: 'GEN' },
    { code: 'GELIR.ODENECEK', label: 'Ödenecek Gelir Vergisi', group: 'GEN' },
    { code: 'GELIR.DAMGA', label: 'Damga Vergisi', group: 'GEN' },
    { code: 'GELIR.TAHAKKUK', label: 'Tahakkuk Toplam', group: 'GEN' }
  ],
  TAHAKKUK: [
    { code: 'THK.VERG', label: 'Vergi Tutarı', group: 'GEN' },
    { code: 'THK.CEZA', label: 'Vergi Ziyaı Cezası', group: 'GEN' },
    { code: 'THK.FAIZ', label: 'Gecikme Faizi', group: 'GEN' },
    { code: 'THK.TOPLAM', label: 'Tahakkuk Toplam', group: 'GEN' }
  ],
  MAKBUZ: [
    { code: 'MKB.TUTAR', label: 'Tahsil Edilen Tutar', group: 'GEN' },
    { code: 'MKB.VERG', label: 'Vergi Tutarı', group: 'GEN' },
    { code: 'MKB.CEZA', label: 'Ceza ve Faiz', group: 'GEN' }
  ]
};

const TYPE_FIELDS: Record<string, DeclBox[]> = {
  KDV1: KDV1_FIELDS,
  KDV2: KDV2_FIELDS,
  MUHSGK: MUHTASAR_FIELDS,
  KURUM_GECICI: GECICI_VERGI_FIELDS,
  GELIR_GECICI: GECICI_VERGI_FIELDS,
  KURUMLAR: KURUMLAR_BOXES,
  DAMGA: DAMGA_FIELDS,
  SGK_HIZMET: HIZMET_FIELDS,
  SGK_TAHAKKUK: TAHAKKUK_FIELDS,
  GIB_TAHAKKUK: GIB_FIELDS,
  POS_REPORT: POS_FIELDS,
  MIZAN: MIZAN_FIELDS,
  ...GENERIC_FIELDS
};

export function boxesFor(docType: string): DeclBox[] {
  return TYPE_FIELDS[docType] || [];
}

export function isDocType(value: unknown): value is DocType {
  return typeof value === 'string' && (DOC_TYPES as readonly string[]).includes(value);
}

// Title text that decides the declaration type on e-beyanname printouts.
export const CLASSIFY_HINTS = [
  '"KATMA DEĞER VERGİSİ BEYANNAMESİ" + "Gerçek Usulde" => KDV1',
  '"KATMA DEĞER VERGİSİ BEYANNAMESİ" + "Sorumlu Sıfatıyla" => KDV2',
  '"MUHTASAR VE PRİM HİZMET" => MUHSGK',
  '"KURUM GEÇİCİ VERGİ" => KURUM_GECICI',
  '"GELİR GEÇİCİ VERGİ" => GELIR_GECICI',
  '"KURUMLAR VERGİSİ BEYANNAMESİ" => KURUMLAR',
  '"YILLIK GELİR VERGİSİ" => GELIR',
  '"DAMGA VERGİSİ BEYANNAMESİ" => DAMGA',
  '"SİGORTALI HİZMET LİSTESİ" => SGK_HIZMET',
  '"TAHAKKUK FİŞİ" carrying SGK / SİGORTA / PRİM lines (4/A, prim, işsizlik) => SGK_TAHAKKUK',
  '"TAHAKKUK FİŞİ" + "MALİYE BAKANLIĞI" / a vergi dairesi + a four digit tax code (0015, 0003, 0033) => GIB_TAHAKKUK (a GİB accrual slip: it states the amount due and its vade, it is NOT a payment receipt)',
  '"TAHAKKUK FİŞİ" carrying a tax / ceza / faiz accrual for a tax office => TAHAKKUK',
  '"TAHSİLAT MAKBUZU" / "VERGİ TAHSİL" => MAKBUZ',
  '"POS BİLGİLERİ" / "POS SATIŞ RAPORU" / a bank POS statement listing a member merchant number (üye işyeri no) and card sales for a month => POS_REPORT',
  '"MİZAN" / "MİZAN DEFTERİ" / "KESİN MİZAN" / "TRIAL BALANCE" / "GEÇİCİ MİZAN" title over a table of hesap kodu, hesap adı, borç, alacak, borç bakiye, alacak bakiye => MIZAN'
].join('\n');

export const CLASSIFY_SCHEMA = {
  type: 'object',
  properties: {
    doc_type: { type: 'string', enum: [...DOC_TYPES] },
    confidence: { type: 'number', description: '0-1' },
    company_vkn: { type: 'string' },
    company_name: { type: 'string' },
    period_year: { type: 'number' },
    period_month: { type: 'number' },
    period_quarter: { type: 'number' },
    is_correction: { type: 'boolean' },
    evidence: { type: 'string' }
  },
  required: ['doc_type', 'confidence', 'evidence']
};

export function classifyPrompt(companyLines: string): string {
  return [
    'You read Turkish tax documents. Decide what this document is, for which taxpayer and for which period.',
    '',
    'Step 1 - read the TITLE of the document, then classify it into exactly one doc_type:',
    CLASSIFY_HINTS,
    'If the title matches none of them, return UNKNOWN. Never guess.',
    'A document that only shows tax amounts without a declaration title is TAHAKKUK when it is an accrual slip, MAKBUZ when it is a collection receipt.',
    '',
    'Step 2 - read the taxpayer: company_vkn (10 digit VKN or 11 digit TCKN, digits only) and company_name exactly as printed. A declaration belongs to the taxpayer who filed it, not to the tax office.',
    '',
    'Step 3 - read the declared period: period_year (4 digits), period_month (1-12, null for annual declarations), period_quarter (1-4 for provisional tax, else null). Never use the filing date as the period.',
    '',
    'Step 4 - is_correction: true when the document itself is marked as a correction / düzeltme / ek beyanname.',
    '',
    'Step 5 - evidence: quote the exact title line you used for the decision.',
    'confidence: 0-1, how sure you are about doc_type.',
    '',
    'Known companies (for reference only, do not change the type):',
    companyLines
  ].join('\n');
}

export function extractSchema() {
  return {
    type: 'object',
    properties: {
      fields: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            value: { type: 'string' },
            raw_text: { type: 'string' },
            source_label: { type: 'string' },
            page: { type: 'number' },
            confidence: { type: 'number' },
            is_negative: {
              type: 'boolean',
              description: 'true when the printed line carries a (-) deduction marker'
            },
            value_type: { type: 'string', enum: ['number', 'text', 'boolean'] }
          },
          required: ['code', 'value', 'raw_text']
        }
      },
      lines: {
        type: 'array',
        description: 'Table rows of the document (SGK employee list), in printed order',
        items: {
          type: 'object',
          properties: {
            index: { type: 'number' },
            page: { type: 'number' },
            raw_text: { type: 'string' },
            confidence: { type: 'number' },
            values: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  code: { type: 'string' },
                  value: { type: 'string' }
                },
                required: ['code', 'value']
              }
            }
          },
          required: ['values']
        }
      },
      confidence: { type: 'number' },
      notes: { type: 'string' }
    },
    required: ['fields']
  };
}

// Extra reading rules of one part of a multi-part declaration (KURUMLAR).
// KDV 1: the closing lines are read from their own printed labels. The word
// "Devreden" alone is ambiguous and must never be used to pick a box.
const KDV1_NOTES = [
  'The boxes 1015A1.4.01, 1015A1.7.01, 1015A1.7.02 and 1015A1.7.03 are four different printed lines. Match each one by its full printed label, never by the word "Devreden":',
  '- "Önceki Dönemden Devreden İndirilecek KDV" (inside the İNDİRİMLER section) => 1015A1.4.01',
  '- "Sonraki Döneme Devreden Katma Değer Vergisi" (near the end of the form, just before "DİĞER BİLGİLER") => 1015A1.7.01',
  '- "Devrolunan (Eski Mükellef)" => 1015A1.7.02 (usually blank)',
  '- "Ödenmesi Gereken Katma Değer Vergisi" => 1015A1.7.03',
  'Copy the figure printed on the "Sonraki Döneme Devreden Katma Değer Vergisi" line. Never calculate it, never take it from the "Önceki Dönemden Devreden" line, and never copy a figure from another period.',
  'The "POS BİLGİLERİ" section (when the form prints it) lists the card collections per bank with a printed total: 11111 is that printed total of card sales, VAT included. When the section is not printed, leave 11111 blank; never calculate it and never copy a card sales figure from another declaration.',
  'The "İSTİSNA KAPSAMINA GİREN İŞLEMLER" table lists the exempt deliveries of the period, each with its exemption name. Read the printed base (matrah) of each line into its own box, matching by the exemption name printed next to it: "301 - MAL İHRACATI" => 6171, "302 - HİZMET İHRACATI" => 6172, "Teknoloji Geliştirme Bölgelerinde Yapılan İşlemler" => 6173, "Transit ve Gümrük Antrepo ..." => 6174, "311 - Uluslararası Taşımacılık" => 6175, "332 - ... Yeni Makina ve Teçhizat Teslimlerinde İstisna" => 6176, "338 - İmalatçıların Mal İhracatları" => 6177, "Metal, Plastik, Lastik, Kauçuk, Kağıt, Cam Hurda ve Atıklarının Teslimi" => 6179, "350 - Diğerleri" => 6180, "334 - Yabancılara Verilen Sağlık Hizmetlerinde İstisna" => 6181.',
  '6107 is the printed TOTAL line of that exemption table ("İstisna Kapsamına Giren İşlemlere Ait Toplam Teslim ve Hizmet Tutarı - matrah"). Copy the figure printed on it; never add the exemption lines together, and never put a VAT amount in any 61xx box - they are bases (matrah). A line the form does not print stays blank.'
];

export function partNotes(docType: string, group?: string | null): string[] {
  if (docType === 'KURUMLAR') return kurumlarNotes(group);
  if (docType === 'KDV1') return KDV1_NOTES;
  if (docType === 'SGK_HIZMET') return HIZMET_LINE_NOTES;
  if (docType === 'SGK_TAHAKKUK') return TAHAKKUK_NOTES;
  if (docType === 'GIB_TAHAKKUK') return GIB_LINE_NOTES;
  if (docType === 'POS_REPORT') return POS_NOTES;
  if (docType === 'MIZAN') return MIZAN_LINE_NOTES;
  return [];
}

// Documents that carry a table which has to be read row by row.
export function hasLineTable(docType: string): boolean {
  return docType === 'SGK_HIZMET' || docType === 'GIB_TAHAKKUK';
}

// What the lines array holds for each document with a table.
function tableRules(docType: string): string[] {
  if (docType === 'GIB_TAHAKKUK') {
    return [
      'Table rows:',
      '- Fill the lines array with one entry per printed tax row: index (1-based), page, raw_text (the printed row), confidence, and values with the codes kod, tur, matrah, oran, tahakkuk_eden, mahsup_edilen, odenecek, vade.',
      '- The total row is read into GIB.TOPLAM, never into the lines array.',
      ''
    ];
  }
  return [
    'Table rows:',
    '- Fill the lines array with one entry per printed employee row: index (1-based), page, raw_text (the printed row), confidence, and values with the codes listed above in the same left-to-right order.',
    '- The totals (kişi, gün, PEK) are NOT read: code calculates them from the rows.',
    ''
  ];
}

export function extractPrompt(docType: string, boxes: DeclBox[], notes: string[] = []): string {
  const readable = boxes.filter((box) => !box.computed);
  const lines = readable.length
    ? [
        'Read every box below from the document and return exactly one fields entry per code, in this order, with the code copied character by character:',
        ...readable.map((b) => `- ${b.code} | ${b.label}`)
      ]
    : [
        'Read the declaration and return one fields entry per printed figure that carries a tax amount.',
        'Use a short uppercase code built from the declaration name and the figure, e.g. KDV1.HESAPLANAN.'
      ];

  return [
    `You are a data entry operator reading a Turkish ${TYPE_LABELS[docType] || docType}. You only COPY what is printed. You never calculate.`,
    '',
    ...lines,
    '',
    ...(notes.length ? ['Rules for this part of the form:', ...notes.map((note) => `- ${note}`), ''] : []),
    'Rules for every field:',
    '- value: the figure exactly as printed, keeping the Turkish number format (dot for thousands, comma for decimals), e.g. 1.234.567,89. Copy digits, never compute, never reformat, never add a currency symbol.',
    '- raw_text: the same text exactly as it appears in the box, including any symbols.',
    '- source_label: the Turkish label printed next to the box.',
    '- page: the page number the box appears on.',
    '- confidence: 0-1 for this single field.',
    '- A box that is blank, not printed, or unreadable: value "" and confidence 0. Never invent or carry a figure from a neighbouring box.',
    '',
    ...(hasLineTable(docType) ? tableRules(docType) : []),
    'Other rules:',
    '- Read the whole document, including annexes and tables, before answering.',
    '- confidence: overall 0-1 for this reading.',
    '- notes: short Turkish note about anything unreadable or ambiguous, else "".'
  ].join('\n');
}