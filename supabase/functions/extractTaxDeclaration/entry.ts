import { createClientFromRequest } from '../_shared/base44.ts';
import { yapayZekaKotasi } from '../_shared/kota.ts';
import { toNumber, cleanText } from '../_shared/parsing.ts';
import { boxesFor, extractPrompt, extractSchema, isDocType, partNotes } from '../_shared/declarations.ts';
import { hizmetTotals, normalizeHizmetValues, periodFromText, sgkPeriodKey } from '../_shared/sgk.ts';
import { normalizeGibValues, periodFromDonem } from '../_shared/gib.ts';
import { posPeriod } from '../_shared/pos.ts';
import { matchWorkplace, proposeCompany, sicilDigits } from '../_shared/workplace.ts';
import {
  isSpreadsheet,
  mizanBasisOf,
  mizanPeriod,
  mizanPrompt,
  mizanRowSchema,
  mizanSchema,
  mizanValues
} from '../_shared/mizan.ts';

// Step 4 of the pipeline: read the boxes of an already classified declaration.
// Values are copied verbatim; every conversion happens in code afterwards.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const kotaAsildi = await yapayZekaKotasi(base44, user);
    if (kotaAsildi) return kotaAsildi;

    const { document_id, section } = await req.json().catch(() => ({}));
    if (!document_id) return Response.json({ error: 'document_id is required' }, { status: 400 });

    const doc = await base44.entities.TaxDocument.get(document_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!doc) return Response.json({ error: 'Not found' }, { status: 404 });
    if (!doc.file_uri) return Response.json({ error: 'Document has no file' }, { status: 400 });
    if (!isDocType(doc.doc_type) || doc.doc_type === 'UNKNOWN') {
      return Response.json({ error: 'Belge türü seçilmemiş' }, { status: 400 });
    }

    const allBoxes = boxesFor(doc.doc_type);
    const boxes = section ? allBoxes.filter((b) => b.group === section) : allBoxes;

    await base44.entities.TaxDocument.update(document_id, { status: 'processing', error: '' });

    try {
      const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
        file_uri: doc.file_uri,
        expires_in: 900
      });

      const data =
        doc.doc_type === 'MIZAN'
          ? await readMizanFile(base44, doc, signed_url)
          : await readDeclaration(base44, doc.doc_type, boxes, section, signed_url);
      const received = Array.isArray(data.fields) ? data.fields : [];
      const byCode = new Map();
      for (const item of received) {
        const code = cleanText(item.code).toUpperCase();
        if (code && !byCode.has(code)) byCode.set(code, item);
      }

      const readFields = boxes.length
        ? boxes.map((box) => {
            const found = byCode.get(box.code.toUpperCase());
            const valueType = box.value_type || 'number';
            return {
              code: box.code,
              label: box.label,
              group: box.group,
              value_type: valueType,
              value: found ? (valueType === 'boolean' ? booleanText(found.value) : cleanText(found.value)) : '',
              raw_text: found ? cleanText(found.raw_text) : '',
              source_label: found ? cleanText(found.source_label) : '',
              page: found ? toNumber(found.page) ?? 0 : 0,
              confidence: found ? normalizeConfidence(found.confidence) : 0,
              is_negative: Boolean(found?.is_negative),
              manual: false
            };
          })
        : received.map((item, index) => ({
            code: cleanText(item.code).toUpperCase() || `FIELD_${index + 1}`,
            label: cleanText(item.source_label) || cleanText(item.code),
            group: 'GEN',
            value_type: 'text',
            value: cleanText(item.value),
            raw_text: cleanText(item.raw_text),
            source_label: cleanText(item.source_label),
            page: toNumber(item.page) ?? 0,
            confidence: normalizeConfidence(item.confidence),
            is_negative: Boolean(item?.is_negative),
            manual: false
          }));

      // Mizan: every printed account row becomes a DocumentLine. The header totals
      // and the account count are calculated from the rows, never read.
      let mizanHeader: Record<string, any> = {};
      // (Base44 sürümündeki hata düzeltildi: lineRecords tanımlanmadan önce kullanılıyordu → MİZAN okuması ReferenceError veriyordu)
      let lineRecords: any[] = [];
      if (doc.doc_type === 'MIZAN') {
        const rows = Array.isArray(data.rows) ? data.rows : [];
        const mizanLines = rows
          .map((row: any, index: number) => ({
            index: index + 1,
            page: toNumber(row?.page) ?? 0,
            raw_text: cleanText(row?.raw_text) || [row?.hesap_kodu, row?.hesap_adi].filter(Boolean).join(' '),
            confidence: 1,
            values: mizanValues(row)
          }))
          .filter((row: any) => String(row.values[0]?.value || '').trim() !== '');
        lineRecords = mizanLines;

        const setField = (code: string, value: string) => {
          const field = readFields.find((item) => item.code === code);
          if (!field) return;
          field.value = value;
          field.raw_text = value;
          field.confidence = 1;
        };
        const totalBorc = rows.reduce((sum: number, row: any) => sum + (toNumber(row?.borc) ?? 0), 0);
        const totalAlacak = rows.reduce((sum: number, row: any) => sum + (toNumber(row?.alacak) ?? 0), 0);
        const vkn = String(cleanText(data.vkn)).replace(/\D/g, '');
        const basis = doc.mizan_basis || mizanBasisOf(cleanText(data.tur));

        setField('MZN.HESAP_SAYISI', String(mizanLines.length));
        setField('MZN.BORC', trNumber(totalBorc));
        setField('MZN.ALACAK', trNumber(totalAlacak));
        setField('MZN.VKN', vkn);
        setField('MZN.UNVAN', cleanText(data.unvan));
        setField('MZN.DONEM', cleanText(data.donem));
        setField('MZN.TUR', basis === 'monthly' ? 'Aylık' : 'Kümülatif');

        const parsed = mizanPeriod(cleanText(data.donem));
        const year = Number(doc.period_year) || parsed.year || 0;
        const month = Number(doc.period_month) || parsed.month || 0;

        // A mizan carries its own VKN; it identifies the company when none was chosen.
        let companyId = doc.company || '';
        if (!companyId && vkn) {
          const companies = await base44.entities.Company.list().catch(() => []);
          const match = (companies || []).find(
            (item: any) => String(item.vkn || '').replace(/\D/g, '') === vkn
          );
          if (match) companyId = match.id;
        }

        mizanHeader = {
          ...(companyId ? { company: companyId } : {}),
          company_vkn: vkn || doc.company_vkn || '',
          company_name: cleanText(data.unvan) || doc.company_name || '',
          mizan_basis: basis,
          mizan_account_count: mizanLines.length,
          ...(year ? { period_year: year } : {}),
          ...(month ? { period_month: month } : {}),
          confidence: normalizeConfidence(data.confidence) || 1
        };

        // Same company + period already approved: the newer mizan replaces it once
        // the user compares the two (the declaration duplicate flow).
        if (companyId && year && month) {
          const same = await base44.entities.TaxDocument.filter(
            {
              company: companyId,
              doc_type: 'MIZAN',
              period_year: year,
              period_month: month,
              status: { $in: ['approved', 'approved_with_note'] }
            },
            { limit: 5 }
          ).catch(() => ({ items: [] }));
          const duplicate = (same.items || []).find((item: any) => item.id !== document_id);
          if (duplicate) mizanHeader.duplicate_of = duplicate.id;
        }
      }

      // SGK documents: the employee rows of the service list become DocumentLine
      // records and the header totals are calculated from them, never read.
      let sgkHeader: Record<string, any> = {};
      let sgkNeedsCompany = false;
      if (doc.doc_type === 'SGK_HIZMET' || doc.doc_type === 'SGK_TAHAKKUK') {
        const headerValue = (code: string) => {
          const found = readFields.find((field) => field.code === code);
          return cleanText(found?.value);
        };
        const periodText = headerValue(doc.doc_type === 'SGK_HIZMET' ? 'HZM.DONEM' : 'SGK.DONEM');
        const parsed = periodFromText(periodText);
        const year = Number(doc.period_year) || parsed.year || 0;
        const month = Number(doc.period_month) || parsed.month || 0;

        if (doc.doc_type === 'SGK_HIZMET') {
          const rows = Array.isArray(data.lines) ? data.lines : [];
          lineRecords = rows
            .map((line: any, index: number) => ({
              index: index + 1,
              page: toNumber(line?.page) ?? 0,
              raw_text: cleanText(line?.raw_text),
              confidence: normalizeConfidence(line?.confidence),
              values: normalizeHizmetValues(line?.values, year, month)
            }))
            .filter((row: any) => row.values.some((value: any) => String(value.value || '').trim() !== ''));

          const totals = hizmetTotals(lineRecords);
          const setTotal = (code: string, amount: number) => {
            const field = readFields.find((item) => item.code === code);
            if (!field) return;
            field.value = trNumber(amount);
            field.raw_text = trNumber(amount);
            field.value_type = 'number';
            field.confidence = 1;
          };
          setTotal('HZM.KISI', totals.kisi);
          setTotal('HZM.GUN', totals.gun);
          setTotal('HZM.PEK', totals.pek);
        }

        const sicilRaw = headerValue('HZM.SICIL') || headerValue('SGK.SICIL');
        const sicil = sicilDigits(sicilRaw);
        const unvan = headerValue('HZM.UNVAN') || headerValue('SGK.UNVAN');

        // An SGK document carries no VKN. The workplace registry number decides the
        // company; when it is not on record yet, the printed workplace title is
        // proposed and the user confirms it on the review screen.
        let companyId = doc.company || '';
        let workplaceId = '';
        let proposedId = '';
        if (!companyId && sicil) {
          const workplacePage = await base44.entities.CompanyWorkplace.filter({}, { limit: 500 }).catch(
            () => ({ items: [] })
          );
          const match = matchWorkplace(workplacePage.items || [], sicil);
          if (match) {
            companyId = match.company_id;
            workplaceId = match.id;
          }
        }
        if (!companyId && unvan) {
          const companies = await base44.entities.Company.list().catch(() => []);
          proposedId = proposeCompany(companies || [], unvan)?.id || '';
        }
        sgkNeedsCompany = !companyId || Boolean(proposedId);

        sgkHeader = {
          isyeri_sicil_no: sicilRaw,
          ...(sicil ? { sicil_no_digits: sicil } : {}),
          ...(workplaceId ? { workplace: workplaceId } : {}),
          ...(companyId ? { company: companyId } : {}),
          proposed_company: proposedId,
          company_name: unvan || doc.company_name || '',
          belge_cesidi: headerValue('HZM.BELGE_CESIDI') || headerValue('SGK.BELGE_TURU'),
          mahiyet: headerValue('HZM.MAHIYET') || headerValue('SGK.MAHIYET'),
          kanun: headerValue('HZM.KANUN') || headerValue('SGK.KANUN'),
          fis_no: headerValue('SGK.FIS_NO')
        };

        sgkHeader.period_key = sgkPeriodKey({
          company: companyId,
          sicil: sicil || sicilRaw,
          year,
          month,
          belge: sgkHeader.belge_cesidi,
          kanun: sgkHeader.kanun,
          mahiyet: sgkHeader.mahiyet
        });
        if (!doc.period_year && year) sgkHeader.period_year = year;
        if (!doc.period_month && month) sgkHeader.period_month = month;
      }

      // GİB accrual slip: the tax table becomes DocumentLine records and the
      // header gives the slip number (its unique key), the period and the vade.
      let gibHeader: Record<string, any> = {};
      let gibDuplicate: any = null;
      if (doc.doc_type === 'GIB_TAHAKKUK') {
        const headerValue = (code: string) =>
          cleanText(readFields.find((field) => field.code === code)?.value);

        const rows = Array.isArray(data.lines) ? data.lines : [];
        lineRecords = rows
          .map((line: any, index: number) => ({
            index: index + 1,
            page: toNumber(line?.page) ?? 0,
            raw_text: cleanText(line?.raw_text),
            confidence: normalizeConfidence(line?.confidence),
            values: normalizeGibValues(line?.values)
          }))
          .filter((row: any) => row.values.some((value: any) => String(value.value || '').trim() !== ''));

        const donem = periodFromDonem(headerValue('GIB.DONEM_BIT'));
        const year = Number(doc.period_year) || donem.year || 0;
        const month = Number(doc.period_month) || donem.month || 0;

        // The VKN printed on the slip identifies the company when none matched.
        let companyId = doc.company || '';
        const vkn = String(headerValue('GIB.VKN')).replace(/\D/g, '');
        if (!companyId && vkn) {
          const companies = await base44.entities.Company.list().catch(() => []);
          const match = (companies || []).find(
            (item: any) => String(item.vkn || '').replace(/\D/g, '') === vkn
          );
          if (match) {
            companyId = match.id;
            gibHeader.company = match.id;
          }
        }

        const anaKod = String(headerValue('GIB.ANA_KOD')).replace(/\D/g, '').padStart(4, '0');
        const dueDate =
          lineRecords
            .map((row: any) =>
              String((row.values || []).find((value: any) => value.code === 'vade')?.value || '')
            )
            .find(Boolean) || '';

        const toplam = toNumber(headerValue('GIB.TOPLAM'));

        gibHeader = {
          ...gibHeader,
          tahakkuk_no: headerValue('GIB.TAHK_NO'),
          vergi_dairesi: headerValue('GIB.VDK'),
          ana_vergi_kodu: anaKod === '0000' ? '' : anaKod,
          ana_vergi_adi: headerValue('GIB.ANA_ADI'),
          due_date: dueDate || null,
          company_vkn: vkn || doc.company_vkn || '',
          company_name: headerValue('GIB.UNVAN') || doc.company_name || '',
          ...(toplam !== null ? { total_amount: toplam } : {})
        };
        if (!doc.period_year && year) gibHeader.period_year = year;
        if (!doc.period_month && month) gibHeader.period_month = month;

        // Link to the declaration by company + period + main tax code. The code
        // table lives in settings (TaxSetting group "mapping"), defaults below.
        const linkedType = await declarationTypeOfCode(base44, anaKod);
        if (companyId && linkedType && year && month) {
          const quarter = Math.ceil(month / 3);
          const page = await base44.entities.TaxDocument.filter(
            {
              company: companyId,
              doc_type: linkedType,
              period_year: year,
              ...(quarter && ['KURUM_GECICI', 'GELIR_GECICI'].includes(linkedType)
                ? { period_quarter: quarter }
                : { period_month: month }),
              status: { $nin: ['rejected', 'superseded'] }
            },
            { sort: '-version', limit: 1 }
          ).catch(() => ({ items: [] }));
          const declaration = page.items?.[0];
          if (declaration) gibHeader.linked_document = declaration.id;
        }

        // A re-printed slip has a different file but the same tahakkuk number:
        // the first record is kept and the new one is rejected as a duplicate.
        if (gibHeader.tahakkuk_no) {
          const same = await base44.entities.TaxDocument.filter(
            {
              tahakkuk_no: gibHeader.tahakkuk_no,
              status: { $nin: ['rejected', 'superseded'] }
            },
            { limit: 5 }
          ).catch(() => ({ items: [] }));
          gibDuplicate = (same.items || []).find((item: any) => item.id !== document_id) || null;
        }
      }

      // POS report: the header carries the bank, the member merchant number and the
      // card sales total of the month; the printed VKN identifies the company.
      let posHeader: Record<string, any> = {};
      if (doc.doc_type === 'POS_REPORT') {
        const headerValue = (code: string) => cleanText(readFields.find((field) => field.code === code)?.value);
        const parsed = posPeriod(headerValue('POS.DONEM'));
        const year = Number(doc.period_year) || parsed.year || 0;
        const month = Number(doc.period_month) || parsed.month || 0;

        let companyId = doc.company || '';
        const vkn = String(headerValue('POS.VKN')).replace(/\D/g, '');
        if (!companyId && vkn) {
          const companies = await base44.entities.Company.list().catch(() => []);
          const match = (companies || []).find(
            (item: any) => String(item.vkn || '').replace(/\D/g, '') === vkn
          );
          if (match) companyId = match.id;
        }

        const total = toNumber(headerValue('POS.TOPLAM'));
        posHeader = {
          ...(companyId && !doc.company ? { company: companyId } : {}),
          company_vkn: vkn || doc.company_vkn || '',
          company_name: headerValue('POS.UNVAN') || doc.company_name || '',
          bank: headerValue('POS.BANKA'),
          member_merchant_no: headerValue('POS.UYE_ISYERI_NO'),
          ...(total !== null ? { card_sales_total: total } : {})
        };
        if (!doc.period_year && year) posHeader.period_year = year;
        if (!doc.period_month && month) posHeader.period_month = month;
      }

      let confidence = toNumber(data.confidence) ?? 0;
      if (confidence > 1) confidence = confidence / 100;

      const existing = doc.extracted_id
        ? await base44.entities.ExtractedData.get(doc.extracted_id).catch(() => null)
        : null;

      let saved;
      if (existing && section) {
        // Re-read one section only: keep every other value and every manual edit.
        const touched = new Set(readFields.map((f) => f.code));
        const known = new Set((existing.fields || []).map((f) => f.code));
        const merged = (existing.fields || []).map((field) => {
          if (!touched.has(field.code)) return field;
          if (field.manual) return field;
          return readFields.find((f) => f.code === field.code) || field;
        });
        // A part read for the first time brings codes the record does not have yet.
        readFields.forEach((field) => {
          if (!known.has(field.code)) merged.push(field);
        });
        const order = new Map(allBoxes.map((box, index) => [box.code, index]));
        merged.sort((a, b) => (order.get(a.code) ?? 1e6) - (order.get(b.code) ?? 1e6));
        saved = await base44.entities.ExtractedData.update(existing.id, {
          fields: merged,
          confidence,
          notes: cleanText(data.notes)
        });
      } else {
        const payload = {
          document: document_id,
          company: doc.company || '',
          doc_type: doc.doc_type,
          period_year: doc.period_year || null,
          period_month: doc.period_month || null,
          version: doc.version || 1,
          fields: readFields,
          confidence,
          notes: cleanText(data.notes)
        };
        saved = existing
          ? await base44.entities.ExtractedData.update(existing.id, payload)
          : await base44.entities.ExtractedData.create(payload);
      }

      // Table rows replace the previous reading of the table.
      if (doc.doc_type === 'SGK_HIZMET' || doc.doc_type === 'GIB_TAHAKKUK' || doc.doc_type === 'MIZAN') {
        await base44.entities.DocumentLine.deleteMany({ document: document_id }).catch(() => null);
        if (lineRecords.length) {
          await base44.entities.DocumentLine.bulkCreate(
            lineRecords.map((row) => ({
              document: document_id,
              company: sgkHeader.company || mizanHeader.company || doc.company || '',
              doc_type: doc.doc_type,
              line_type: doc.doc_type === 'SGK_HIZMET' ? 'employee' : 'line',
              index: row.index,
              page: row.page,
              raw_text: row.raw_text,
              confidence: row.confidence,
              values: row.values
            }))
          );
        }
      }

      // A second approved document with the same workplace, period, kind, law and
      // mahiyet is a duplicate (EK adds, İPTAL subtracts, both are still allowed).
      let duplicateId = '';
      if (sgkHeader.period_key) {
        const same = await base44.entities.TaxDocument.filter(
          {
            period_key: sgkHeader.period_key,
            status: { $in: ['approved', 'approved_with_note'] }
          },
          { limit: 5 }
        ).catch(() => ({ items: [] }));
        duplicateId = (same.items || []).find((item: any) => item.id !== document_id)?.id || '';
      }

      const updated = await base44.entities.TaxDocument.update(document_id, {
        status: gibDuplicate ? 'rejected' : sgkNeedsCompany ? 'needs_company' : 'draft',
        extracted_id: saved.id,
        error: '',
        ...(Object.keys(sgkHeader).length ? sgkHeader : {}),
        ...(Object.keys(gibHeader).length ? gibHeader : {}),
        ...(Object.keys(posHeader).length ? posHeader : {}),
        ...(Object.keys(mizanHeader).length ? mizanHeader : {}),
        ...(duplicateId ? { duplicate_of: duplicateId } : {}),
        ...(gibDuplicate ? { duplicate_of: gibDuplicate.id, duplicate_action: 'duplicate' } : {})
      });

      return Response.json({ document: updated, extracted: saved });
    } catch (error) {
      await base44.entities.TaxDocument.update(document_id, {
        status: 'uploaded',
        error: error.message || 'Okuma başarısız'
      }).catch(() => null);
      return Response.json({ error: 'Extraction failed', details: error.message }, { status: 502 });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// One model call reads the boxes of a declaration.
async function readDeclaration(base44: any, docType: string, boxes: any[], section: string, signedUrl: string) {
  const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt: extractPrompt(docType, boxes, partNotes(docType, section)),
    file_urls: [signedUrl],
    response_json_schema: extractSchema()
  });
  return typeof result === 'string' ? JSON.parse(result) : result || {};
}

// A mizan table: a spreadsheet is read cell by cell, a PDF by the model.
async function readMizanFile(base44: any, doc: any, signedUrl: string) {
  if (isSpreadsheet(doc.file_name, doc.file_mime)) {
    const extracted = await base44.asServiceRole.integrations.Core.ExtractDataFromUploadedFile({
      file_url: signedUrl,
      json_schema: mizanRowSchema()
    });
    if (extracted?.status === 'error') throw new Error(extracted.details || 'Mizan okunamadı');
    const output = extracted?.output;
    const rows = Array.isArray(output) ? output : Array.isArray(output?.rows) ? output.rows : [];
    if (!rows.length) throw new Error('Mizan tablosu okunamadı — hesap kodu / borç / alacak sütunlarını kontrol edin');
    return {
      rows,
      donem: cleanText(output?.donem),
      unvan: cleanText(output?.unvan),
      vkn: cleanText(output?.vkn),
      confidence: 1
    };
  }
  const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt: mizanPrompt(),
    file_urls: [signedUrl],
    response_json_schema: mizanSchema()
  });
  return typeof result === 'string' ? JSON.parse(result) : result || {};
}

// Main tax code of a GİB slip -> declaration type. The editable table lives in
// settings (TaxSetting group "mapping", key gib_code_0015, value_text KDV1).
const GIB_CODE_DEFAULTS: Record<string, string> = {
  '0015': 'KDV1',
  '0003': 'MUHSGK',
  '0033': 'KURUM_GECICI'
};

async function declarationTypeOfCode(base44: any, code: string): Promise<string> {
  if (!code) return '';
  const page = await base44.entities.TaxSetting.filter({ group: 'mapping' }, { limit: 100 }).catch(
    () => ({ items: [] })
  );
  const rows = page.items || [];
  const row = rows.find((item: any) => String(item.key || '').endsWith(code));
  const mapped = cleanText(row?.value_text).toUpperCase();
  if (mapped) return mapped;
  return GIB_CODE_DEFAULTS[code] || '';
}

// Evet / Hayır questions are stored as booleans, never as the printed words.
function booleanText(value) {
  if (value === true || value === false) return value ? 'true' : 'false';
  const text = cleanText(value).toLowerCase();
  if (!text) return '';
  if (/^(true|evet|e|yes|y|1|x|✓|var)$/.test(text)) return 'true';
  if (/^(false|hayır|hayir|h|no|n|0|yok)$/.test(text)) return 'false';
  return '';
}

function normalizeConfidence(value) {
  const n = toNumber(value);
  if (n === null) return 0;
  return n > 1 ? Math.min(n / 100, 1) : n;
}

// Calculated totals are stored in the same Turkish format the printed boxes use.
function trNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}