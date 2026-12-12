import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { cleanText } from '../../shared/parsing.ts';
import { matchWorkplace, proposeCompany, sicilDigits } from '../../shared/workplace.ts';
import { sgkPeriodKey } from '../../shared/sgk.ts';

// SGK documents carry no VKN: the workplace registry number (İşyeri Sicil No)
// ties them to a company. Called with a document + company it links one document
// and saves the registry number for the company; called alone it re-runs the
// linking for every SGK document already in the system.
const SGK_TYPES = ['SGK_HIZMET', 'SGK_TAHAKKUK'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const documentId = cleanText(body.document_id);
    const companyId = cleanText(body.company_id);

    if (documentId) {
      if (!companyId) return Response.json({ error: 'company_id is required' }, { status: 400 });
      return Response.json(await confirmLink(base44, documentId, companyId));
    }
    return Response.json(await relinkAll(base44));
  } catch (error) {
    console.log('linkSgkWorkplaces failed', error?.message);
    return Response.json({ error: error?.message || 'Bağlama başarısız' }, { status: 500 });
  }
}

// The user confirmed the company of one document: link it and keep the workplace.
async function confirmLink(base44, documentId, companyId) {
  const doc = await base44.entities.TaxDocument.get(documentId).catch((e) =>
    e.status === 404 ? null : Promise.reject(e)
  );
  if (!doc) return { error: 'Belge bulunamadı' };

  const company = await base44.entities.Company.get(companyId).catch(() => null);
  if (!company) return { error: 'Şirket bulunamadı' };

  const header = await readHeader(base44, doc);
  const patch = { company: companyId, proposed_company: '' };

  let workplace = null;
  if (header.sicil) {
    workplace = await upsertWorkplace(base44, {
      companyId,
      sicilRaw: header.sicilRaw,
      sicil: header.sicil,
      unvan: header.unvan,
      sgm: header.sgm
    });
    patch.workplace = workplace.id;
    patch.sicil_no_digits = header.sicil;
  }

  const periodKey = periodKeyOf(doc, header, companyId);
  if (periodKey) patch.period_key = periodKey;
  if (doc.status === 'needs_company') patch.status = 'draft';

  const document = await base44.entities.TaxDocument.update(documentId, patch);
  await base44.entities.DocumentLine.updateMany({ document: documentId }, { $set: { company: companyId } }).catch(
    () => null
  );

  return { document, workplace };
}

async function relinkAll(base44) {
  const workplaces = await base44.entities.CompanyWorkplace.filter({}, { limit: 500 }).catch(() => ({ items: [] }));
  const companies = await base44.entities.Company.list().catch(() => []);
  const docs = await allSgkDocs(base44);

  const summary = { checked: 0, linked: 0, proposed: 0, unresolved: 0, details: [] };

  for (const doc of docs) {
    summary.checked += 1;
    const header = await readHeader(base44, doc);
    const patch = {};
    if (header.sicil && header.sicil !== doc.sicil_no_digits) patch.sicil_no_digits = header.sicil;

    let companyId = doc.company || '';
    let workplaceId = doc.workplace || '';
    if (header.sicil) {
      const match = matchWorkplace(workplaces.items || [], header.sicil);
      if (match) {
        companyId = match.company_id;
        workplaceId = match.id;
      }
    }

    // (a) exact registry number: link the document to the workplace's company.
    if (companyId) {
      const periodKey = periodKeyOf(doc, header, companyId);
      patch.company = companyId;
      if (workplaceId) patch.workplace = workplaceId;
      patch.proposed_company = '';
      if (periodKey) patch.period_key = periodKey;
      if (doc.status === 'needs_company') patch.status = 'draft';

      const unchanged =
        doc.company === companyId &&
        doc.workplace === workplaceId &&
        doc.period_key === periodKey &&
        doc.proposed_company === '' &&
        patch.sicil_no_digits === undefined;
      if (!unchanged) {
        await base44.entities.TaxDocument.update(doc.id, patch);
        summary.linked += 1;
        summary.details.push({ document: doc.id, company: companyId, mode: workplaceId ? 'sicil' : 'vkn' });
      }
      continue;
    }

    // (b) the printed workplace title proposes the company; the user confirms it.
    const proposed = proposeCompany(companies, header.unvan);
    if (proposed) {
      patch.proposed_company = proposed.id;
      summary.proposed += 1;
      summary.details.push({ document: doc.id, company: proposed.id, mode: 'unvan' });
    } else {
      patch.proposed_company = '';
      summary.unresolved += 1;
      summary.details.push({ document: doc.id, company: '', mode: 'none' });
    }
    if (!['approved', 'approved_with_note', 'superseded', 'rejected'].includes(doc.status)) {
      patch.status = 'needs_company';
    }
    await base44.entities.TaxDocument.update(doc.id, patch);
  }

  return summary;
}

async function allSgkDocs(base44) {
  const out = [];
  let cursor = null;
  for (let page = 0; page < 10; page += 1) {
    const res = await base44.entities.TaxDocument.filter(
      { doc_type: { $in: SGK_TYPES }, status: { $nin: ['rejected', 'superseded'] } },
      { sort: 'created_date', limit: 200, ...(cursor ? { cursor } : {}) }
    ).catch(() => ({ items: [] }));
    out.push(...(res.items || []));
    cursor = res.next_cursor;
    if (!res.has_more || !cursor) break;
  }
  return out;
}

// The printed header of an SGK document, read from the stored boxes.
async function readHeader(base44, doc) {
  const extracted = doc.extracted_id
    ? await base44.entities.ExtractedData.get(doc.extracted_id).catch(() => null)
    : null;
  const fields = extracted?.fields || [];
  const value = (codes) => {
    for (const code of codes) {
      const text = cleanText(fields.find((item) => item.code === code)?.value);
      if (text) return text;
    }
    return '';
  };
  const sicilRaw = cleanText(doc.isyeri_sicil_no) || value(['HZM.SICIL', 'SGK.SICIL', '1003A.0.SICIL']);
  return {
    sicilRaw,
    sicil: sicilDigits(sicilRaw),
    unvan: value(['HZM.UNVAN', 'SGK.UNVAN']) || cleanText(doc.company_name),
    sgm: value(['HZM.SGM'])
  };
}

async function upsertWorkplace(base44, { companyId, sicilRaw, sicil, unvan, sgm }) {
  const page = await base44.entities.CompanyWorkplace.filter({ sicil_no_digits: sicil }, { limit: 1 }).catch(
    () => ({ items: [] })
  );
  const existing = page.items?.[0];
  const payload = {
    company_id: companyId,
    sicil_no_raw: cleanText(sicilRaw) || sicil,
    sicil_no_digits: sicil,
    active: true,
    ...(cleanText(unvan) ? { unvan: cleanText(unvan) } : {}),
    ...(cleanText(sgm) ? { sgm: cleanText(sgm) } : {})
  };
  if (existing) return base44.entities.CompanyWorkplace.update(existing.id, payload);
  return base44.entities.CompanyWorkplace.create(payload);
}

// company + workplace + period + document kind + law + mahiyet
function periodKeyOf(doc, header, companyId) {
  const year = Number(doc.period_year) || null;
  const month = Number(doc.period_month) || null;
  if (!year) return '';
  return sgkPeriodKey({
    company: companyId,
    sicil: header.sicil || doc.isyeri_sicil_no,
    year,
    month,
    belge: doc.belge_cesidi,
    kanun: doc.kanun,
    mahiyet: doc.mahiyet
  });
}