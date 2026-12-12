import { createClientFromRequest } from '../_shared/base44.ts';
import { yapayZekaKotasi } from '../_shared/kota.ts';
import { toNumber, cleanText, cleanDate, normalizeVkn } from '../_shared/parsing.ts';
import {
  FORCED_TYPES,
  FORCED_LABELS,
  AMOUNT_RULES,
  declarationFieldsFor
} from '../_shared/kdvDeclarations.ts';

const DOC_TYPES = [
  'sales_invoice',
  'purchase_invoice',
  'retail_receipt',
  'waybill',
  'bank_statement',
  'bank_receipt',
  'check_note',
  'payroll',
  'rent_receipt',
  'contract',
  'kdv1_declaration',
  'kdv2_declaration',
  'muhtasar_declaration',
  'sgk_declaration',
  'damga_declaration',
  'gecici_vergi_declaration',
  'kurumlar_declaration',
  'kv_artirim_declaration',
  'kdv_artirim_declaration',
  'gekap_declaration',
  'stok_beyan_declaration',
  'other'
];

const ISSUER_SIDE_TYPES = ['sales_invoice', 'retail_receipt', 'waybill'];

const TYPE_HINTS = {
  sales_invoice: 'Sales invoice (Satış Faturası) issued by the taxpayer to a customer',
  purchase_invoice: 'Purchase invoice (Alış Faturası) received by the taxpayer from a supplier',
  retail_receipt: 'Retail sales receipt or cash register receipt (Perakende Satış Fişi / Yazar Kasa Fişi / e-Arşiv Fişi)',
  waybill: 'Dispatch note / delivery note (Sevk İrsaliyesi / İrsaliye)',
  bank_statement: 'Bank account statement (Hesap Özeti / Ekstre)',
  bank_receipt: 'Bank receipt, transfer or EFT slip (Banka Dekontu / Havale Makbuzu)',
  check_note: 'Cheque or promissory note (Çek / Senet)',
  payroll: 'Payroll / salary slip (Bordro / Ücret Pusulası)',
  rent_receipt: 'Rent receipt or rent invoice (Kira Makbuzu / Kira Faturası)',
  contract: 'Signed agreement or contract (Sözleşme)',
  kdv1_declaration: 'KDV declaration (Katma Değer Vergisi Beyannamesi / KDV 1 Beyannamesi)',
  kdv2_declaration: 'KDV 2 declaration (KDV 2 Beyannamesi) - only when the user pre-selected it',
  muhtasar_declaration: 'Withholding declaration (Muhtasar ve Prim Hizmet Beyannamesi)',
  sgk_declaration: 'SGK monthly premium service declaration (Aylık Prim ve Hizmet Belgesi)',
  damga_declaration: 'Stamp tax declaration (Damga Vergisi Beyannamesi)',
  gecici_vergi_declaration: 'Provisional tax return (Geçici Vergi Beyannamesi)',
  kurumlar_declaration: 'Corporate income tax return (Kurumlar Vergisi Beyannamesi)',
  kv_artirim_declaration: 'Corporate tax base increase notification (Kurumlar Vergisi Matrah Artırım Bildirimi, 4510 KVMA)',
  kdv_artirim_declaration: 'VAT base increase notification (KDV Artırım Bildirimi, 4515 KDMA)',
  gekap_declaration: 'Recycling contribution share declaration (Geri Kazanım Katılım Payı Beyannamesi, 0058 GKKP)',
  stok_beyan_declaration: 'Stock declaration VAT return (Stok Beyanı KDV Beyannamesi, 4520 KDVS)',
  other: 'Other Turkish tax or accounting document (notice, court paper, receipt)'
};

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    doc_type: { type: 'string', enum: DOC_TYPES },
    issuer_name: { type: 'string' },
    issuer_vkn: { type: 'string' },
    receiver_name: { type: 'string' },
    receiver_vkn: { type: 'string' },
    matched_company_id: { type: 'string' },
    doc_number: { type: 'string' },
    doc_date: { type: 'string' },
    counterparty_name: { type: 'string' },
    counterparty_vkn: { type: 'string' },
    net_amount: { type: 'number' },
    kdv_rate: { type: 'number' },
    kdv_amount: { type: 'number' },
    stopaj_amount: { type: 'number' },
    total_amount: { type: 'number' },
    extra_fields: {
      type: 'array',
      items: {
        type: 'object',
        properties: { label: { type: 'string' }, value: { type: 'string' } }
      }
    },
    declaration_fields: {
      type: 'array',
      items: {
        type: 'object',
        properties: { code: { type: 'string' }, value: { type: 'string' } }
      }
    },
    line_items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          description: { type: 'string' },
          quantity: { type: 'number' },
          unit_price: { type: 'number' },
          kdv_rate: { type: 'number' },
          net_amount: { type: 'number' },
          kdv_amount: { type: 'number' },
          total_amount: { type: 'number' }
        }
      }
    },
    confidence: { type: 'number' },
    extraction_notes: { type: 'string' }
  },
  required: ['total_amount', 'doc_type']
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const kotaAsildi = await yapayZekaKotasi(base44, user);
    if (kotaAsildi) return kotaAsildi;

    const { document_id } = await req.json().catch(() => ({}));
    if (!document_id) return Response.json({ error: 'document_id is required' }, { status: 400 });

    const doc = await base44.entities.Document.get(document_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!doc) return Response.json({ error: 'Not found' }, { status: 404 });
    if (!doc.file_uri) return Response.json({ error: 'Document has no file' }, { status: 400 });

    // Declarations the user classified before upload: extract their exact boxes
    // instead of re-classifying the document.
    const forcedType = FORCED_TYPES.includes(doc.doc_type) ? doc.doc_type : null;
    const forcedFields = forcedType ? declarationFieldsFor(forcedType) : [];

    // Kullanıcının yetkisiyle: müşteri yalnızca kendi şirketlerini eşleştirebilir (başkalarının şirket adları yapay zekâya gitmez)
    const companies = await base44.entities.Company.list().catch(() => []);
    const companyLines = companies.length
      ? companies
          .map((c) => `- id: ${c.id} | name: ${c.name} | VKN: ${c.vkn || 'yok'}`)
          .join('\n')
      : '- (no companies registered yet)';

    await base44.entities.Document.update(document_id, { status: 'processing' });

    try {
      const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
        file_uri: doc.file_uri,
        expires_in: 900
      });

      const declLines = forcedType
        ? [
            '',
            `Step 4 - read every box of this ${FORCED_LABELS[forcedType]} and return declaration_fields with exactly one entry per code below, in this order, the code copied exactly:`,
            ...forcedFields.map((f) => `- ${f.code} | ${f.label}`),
            'For each code: value is the figure printed in that box as plain text with a dot decimal separator and no thousand separators (Turkish 1.234,56 -> 1234.56); percentages as a number; dates as YYYY-MM-DD; an empty string when the box is blank or not printed on this form. Never shift a figure into a neighbouring code.',
            '',
            'Amount mapping for this declaration:',
            ...(AMOUNT_RULES[forcedType] || []),
            '- kdv_rate = 0 (the arithmetic self-check above does not apply to this declaration).',
            '- doc_date = the first day of the declared period shown in the Dönem / Yılı boxes, e.g. 2026-07-01.',
            '- extra_fields may still list any other labelled figure on the form that is not in the code list above.'
          ]
        : [];
      const prompt = [
        'You are a Turkish accounting document classification and data extraction engine. Read the attached document and return structured accounting data.',
        '',
        ...(forcedType
          ? [
              `Step 1 - the user pre-classified this document before upload as ${FORCED_LABELS[forcedType]}. Do not reclassify it: return doc_type = '${forcedType}'.`
            ]
          : [
              'Step 1 - classify the document into exactly one of these types: ' + DOC_TYPES.join(', ') + '.',
              'Use kdv2_declaration only when the user pre-selected it; a KDV declaration detected by you is kdv1_declaration.',
              'Type meanings:',
              ...DOC_TYPES.map((k) => `- ${k}: ${TYPE_HINTS[k]}`)
            ]),
        '',
        'Step 2 - identify the two parties of the document:',
        '- issuer_* : the party that issued the document (seller, landlord, bank, employer, or the taxpayer who filed a declaration).',
        '- receiver_* : the party the document is addressed to (buyer, tenant, account holder, employee, tax office).',
        '- VKN/TCKN is the 10 or 11 digit tax number printed on the document. Return digits only.',
        '',
        'Step 3 - decide which of OUR companies this document belongs to, using the tax number shown on the document:',
        'Known companies:',
        companyLines,
        '',
        'Matching rules:',
        '- Compare the document tax numbers digit by digit with the VKN of each known company. Ignore spaces, dots and dashes.',
        '- A sales invoice, retail receipt or dispatch note belongs to the company that issued it (issuer). A purchase invoice, rent receipt, bank statement, payroll, contract or declaration belongs to the company it was addressed to (receiver), unless only the other tax number matches a known company.',
        '- matched_company_id must be the exact id of the matching company from the list above, or an empty string when none of the tax numbers matches. Never invent an id and never guess by name similarity alone.',
        '',
        'Extraction rules:',
        '- Amounts must be plain decimal numbers with a dot decimal separator, no currency symbols and no thousand separators (e.g. 12345.67).',
        '- Turkish amounts use "." for thousands and "," for decimals, so "1.234,56" must be returned as 1234.56.',
        '- Dates must be ISO format YYYY-MM-DD. Turkish documents write dates as day.month.year.',
        '- kdv_rate is a percentage number (1, 10, 20 ...).',
        '- net_amount is the amount before VAT, kdv_amount is the VAT, total_amount is the gross payable amount.',
        '- stopaj_amount is the withholding amount if the document shows one, otherwise 0.',
        '- counterparty_name / counterparty_vkn are the other party on the document relative to the taxpayer company (supplier, customer, landlord, bank or employee name).',
        '- line_items: one entry per invoice line, statement row or payroll line, with every column that carries a number (sku/description, quantity, unit price, kdv rate, net, kdv, total). Keep descriptions in their original Turkish text. Include discount lines as their own row. Skip summary/total rows.',
        'Document-type specific mapping (documents do NOT share the same fields):',
        '- A tahakkuk fisi (accrual slip) and the declaration itself belong to the declaration type of the tax they cover: Gelir Vergisi Stopaj/Muhtasar -> muhtasar_declaration, KDV -> kdv1_declaration, Kurum Gecici Vergi -> gecici_vergi_declaration, Kurumlar -> kurumlar_declaration, Damga -> damga_declaration, SGK tahakkuk fisi / Sigortali Hizmet Listesi -> sgk_declaration.',
        '- kdv1_declaration: net_amount = matrah, kdv_amount = hesaplanan KDV, total_amount = odenecek KDV (0 if carried over).',
        '- muhtasar_declaration: net_amount = odemelerin gayrisafi tutari / matrah, stopaj_amount = vergi kesinti tutari, total_amount = odenecek toplam.',
        '- sgk_declaration: net_amount = prime esas kazanc toplami, total_amount = odenecek net tutar.',
        '- gecici_vergi_declaration: net_amount = gecici vergi matrahi, total_amount = odenecek gecici vergi (or hesaplanan if nothing is payable).',
        '- kurumlar_declaration: net_amount = kurumlar vergisi matrahi, total_amount = hesaplanan kurumlar vergisi.',
        '- Declarations, bank slips, cheques and contracts usually have no line_items: return an empty array.',
        '- For declarations / tahakkuk fisi use the first day of the tax period month as doc_date (e.g. 2026-07-01), not the filing date.',
        '- Be exhaustive: read the whole document, including headers, footers, stamps, small print, tables and annexes, before deciding the type, the parties and the amounts.',
        '- extra_fields: list EVERY other labelled figure, value or date printed on THIS document that is not covered by the standard fields, up to 25 entries, as { label, value }. Read the figures field by field instead of summarising. label in Turkish exactly as printed; value as plain text (amounts with dot decimal, no thousand separators, percentages as a number, dates as YYYY-MM-DD). Do not leave a labelled figure out. Examples: SGK -> Kisi sayisi, Gun sayisi, Prime esas kazanc, Toplam prim, Isci primi, Isveren primi, Prim indirimi, Issizlik sigorta primi, Damga vergisi, Vade tarihi, Isyeri sicil no; Muhtasar -> Calisan sayisi, Ucret, Serbest meslek, Kira, Damga vergisi, Vergi kesintisi toplami, Vade tarihi; e-Beyanname printouts -> Vergi dairesi, Vergi dairesi mudurlugu, Donem, Gecici vergi donemi, Yili, Onay zamani, Beyan tarihi, Vade tarihi; Gecici vergi / Kurumlar -> Donem, Ticari bilanco kari, KKEG, Zarar mahsubu, Gecici vergi matrahi, Hesaplanan vergi, Mahsup edilen gecici vergi, Odenmesi gereken, Vade tarihi; KDV -> Matrah, Hesaplanan KDV, Indirilecek KDV, Devreden KDV, Odenmesi gereken, Vade tarihi; Invoice -> Mal/hizmet toplami, Iskonto, KDV oranlari, Odeme sekli, IBAN, Vade tarihi; Bank slip -> IBAN, Aciklama, Islem tarihi, Valör; Cheque -> Vade tarihi, Banka, Seri no; Contract -> Taraflar, Sure, Baslangic, Bitis, Odeme plani. Skip a figure only when it is truly not on the document.',
        '- Arithmetic self-check: verify that net_amount + kdv_amount = total_amount (allow rounding), that line_items add up to net_amount and their KDV to kdv_amount. If a total disagrees with its parts, keep the printed total and describe the mismatch briefly in extraction_notes.',
        '- If a value cannot be read, use an empty string for text and 0 for amounts. Never invent values.',
        '- confidence: 0-100, how reliable this extraction is.',
        '- extraction_notes: short notes in Turkish about unreadable or ambiguous parts, or an empty string.',
        ...declLines
      ].join('\n');

      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        file_urls: [signed_url],
        response_json_schema: RESPONSE_SCHEMA
      });

      const data = typeof result === 'string' ? JSON.parse(result) : result || {};

      const docType =
        forcedType || (DOC_TYPES.includes(data.doc_type) ? data.doc_type : doc.doc_type || 'other');
      const docDate = cleanDate(data.doc_date);

      const byVkn = new Map();
      for (const c of companies) {
        const vkn = normalizeVkn(c.vkn);
        if (vkn) byVkn.set(vkn, c);
      }

      const issuerVkn = normalizeVkn(data.issuer_vkn);
      const receiverVkn = normalizeVkn(data.receiver_vkn);
      const otherVkn = normalizeVkn(data.counterparty_vkn);
      const orderedVkns = ISSUER_SIDE_TYPES.includes(docType)
        ? [issuerVkn, receiverVkn, otherVkn]
        : [receiverVkn, issuerVkn, otherVkn];

      let matched = null;
      for (const vkn of orderedVkns) {
        if (vkn && byVkn.has(vkn)) {
          matched = byVkn.get(vkn);
          break;
        }
      }
      if (!matched && data.matched_company_id) {
        matched = companies.find((c) => c.id === data.matched_company_id) || null;
      }

      const lineItems = Array.isArray(data.line_items)
        ? data.line_items
            .map((li) => ({
              description: cleanText(li.description),
              quantity: toNumber(li.quantity),
              unit_price: toNumber(li.unit_price),
              kdv_rate: toNumber(li.kdv_rate),
              net_amount: toNumber(li.net_amount),
              kdv_amount: toNumber(li.kdv_amount),
              total_amount: toNumber(li.total_amount)
            }))
            .filter((li) => li.description || li.net_amount !== null || li.total_amount !== null)
        : [];

      // Keep every box of the declaration, in form order, even when it is blank.
      const receivedDeclFields = Array.isArray(data.declaration_fields) ? data.declaration_fields : [];
      const declarationFields = forcedType
        ? forcedFields.map((f) => {
            const found = receivedDeclFields.find((x) => cleanText(x.code) === f.code);
            return { code: f.code, label: f.label, group: f.group, value: found ? cleanText(found.value) : '' };
          })
        : null;

      const monthFromDate = docDate ? Number(docDate.slice(5, 7)) : null;
      const yearFromDate = docDate ? Number(docDate.slice(0, 4)) : null;

      const updated = await base44.entities.Document.update(document_id, {
        status: 'review',
        doc_type: docType,
        ...(matched ? { company: matched.id } : {}),
        doc_number: cleanText(data.doc_number),
        doc_date: docDate || undefined,
        period_month: monthFromDate || doc.period_month || null,
        period_year: yearFromDate || doc.period_year || null,
        counterparty_name: cleanText(data.counterparty_name),
        counterparty_vkn: cleanText(data.counterparty_vkn),
        net_amount: toNumber(data.net_amount) ?? 0,
        kdv_rate: toNumber(data.kdv_rate) ?? 0,
        kdv_amount: toNumber(data.kdv_amount) ?? 0,
        stopaj_amount: toNumber(data.stopaj_amount) ?? 0,
        total_amount: toNumber(data.total_amount) ?? 0,
        line_items: lineItems,
        extra_fields: Array.isArray(data.extra_fields)
          ? data.extra_fields
              .map((f) => ({ label: cleanText(f.label), value: cleanText(f.value) }))
              .filter((f) => f.label && f.value)
          : [],
        ...(declarationFields ? { declaration_fields: declarationFields } : {}),
        confidence: toNumber(data.confidence) ?? 0,
        extraction_notes: cleanText(data.extraction_notes)
      });

      return Response.json({
        document: updated,
        matched_company: matched ? { id: matched.id, name: matched.name } : null
      });
    } catch (error) {
      await base44.entities.Document.update(document_id, {
        status: 'failed',
        extraction_notes: error.message || 'Extraction failed'
      }).catch(() => null);
      return Response.json({ error: 'Extraction failed', details: error.message }, { status: 502 });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}