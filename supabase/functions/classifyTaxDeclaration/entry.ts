import { createClientFromRequest } from '../_shared/base44.ts';
import { yapayZekaKotasi } from '../_shared/kota.ts';
import { normalizeVkn, toNumber, cleanText } from '../_shared/parsing.ts';
import { CLASSIFY_SCHEMA, classifyPrompt, isDocType, TYPE_LABELS } from '../_shared/declarations.ts';

// Step 2 of the pipeline: read the title of an uploaded file and decide
// what it is, for which company and for which period. No numbers are touched.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const kotaAsildi = await yapayZekaKotasi(base44, user);
    if (kotaAsildi) return kotaAsildi;

    const { document_id } = await req.json().catch(() => ({}));
    if (!document_id) return Response.json({ error: 'document_id is required' }, { status: 400 });

    const doc = await base44.entities.TaxDocument.get(document_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!doc) return Response.json({ error: 'Not found' }, { status: 404 });
    if (!doc.file_uri) return Response.json({ error: 'Document has no file' }, { status: 400 });

    const companies = await base44.entities.Company.list().catch(() => []);
    const companyLines = companies.length
      ? companies.map((c) => `- ${c.name} | VKN: ${c.vkn || 'yok'}`).join('\n')
      : '- (kayıtlı şirket yok)';

    await base44.entities.TaxDocument.update(document_id, { status: 'processing', error: '' });

    try {
      const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
        file_uri: doc.file_uri,
        expires_in: 900
      });

      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: classifyPrompt(companyLines),
        file_urls: [signed_url],
        response_json_schema: CLASSIFY_SCHEMA
      });

      const data = typeof result === 'string' ? JSON.parse(result) : result || {};
      const docType = isDocType(data.doc_type) ? data.doc_type : 'UNKNOWN';
      let confidence = toNumber(data.confidence) ?? 0;
      if (confidence > 1) confidence = confidence / 100;

      const vkn = normalizeVkn(data.company_vkn);
      const byVkn = new Map();
      for (const c of companies) {
        const key = normalizeVkn(c.vkn);
        if (key) byVkn.set(key, c);
      }
      const matched = vkn && byVkn.has(vkn) ? byVkn.get(vkn) : null;

      const year = toNumber(data.period_year);
      const month = toNumber(data.period_month);
      const quarter = toNumber(data.period_quarter);

      const needsType = docType === 'UNKNOWN' || confidence < 0.8;

      const updated = await base44.entities.TaxDocument.update(document_id, {
        doc_type: docType,
        confidence,
        evidence: cleanText(data.evidence),
        company_vkn: vkn,
        company_name: cleanText(data.company_name),
        ...(matched ? { company: matched.id } : {}),
        period_year: year && year > 2000 ? year : null,
        period_month: month && month >= 1 && month <= 12 ? month : null,
        period_quarter: quarter && quarter >= 1 && quarter <= 4 ? quarter : null,
        is_correction: Boolean(data.is_correction),
        status: needsType ? 'needs_type' : 'uploaded',
        error: ''
      });

      // Duplicate: an approved declaration already covers this company + type + period.
      // SGK documents are matched later, on workplace + kind + law + mahiyet.
      let duplicate = null;
      if (
        !needsType &&
        updated.company &&
        updated.period_year &&
        !['SGK_HIZMET', 'SGK_TAHAKKUK', 'GIB_TAHAKKUK', 'POS_REPORT'].includes(docType)
      ) {
        const query = {
          company: updated.company,
          doc_type: docType,
          period_year: updated.period_year,
          status: { $in: ['approved', 'approved_with_note'] }
        };
        if (updated.period_month) query.period_month = updated.period_month;
        const existing = await base44.entities.TaxDocument.filter(query, { sort: '-version', limit: 1 });
        duplicate = existing.items?.[0] || null;
      }

      if (duplicate) {
        await base44.entities.TaxDocument.update(document_id, { duplicate_of: duplicate.id });
      }

      return Response.json({
        document: { ...updated, duplicate_of: duplicate ? duplicate.id : '' },
        type_label: TYPE_LABELS[docType],
        matched_company: matched ? { id: matched.id, name: matched.name } : null,
        duplicate: duplicate
          ? {
              id: duplicate.id,
              version: duplicate.version,
              approved_at: duplicate.approved_at,
              file_name: duplicate.file_name
            }
          : null
      });
    } catch (error) {
      await base44.entities.TaxDocument.update(document_id, {
        status: 'uploaded',
        error: error.message || 'Sınıflandırma başarısız'
      }).catch(() => null);
      return Response.json({ error: 'Classification failed', details: error.message }, { status: 502 });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}