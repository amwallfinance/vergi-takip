import { createClientFromRequest } from '../_shared/base44.ts';
import { yapayZekaKotasi } from '../_shared/kota.ts';
import { toNumber, cleanText, cleanDate } from '../_shared/parsing.ts';

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    employees: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          full_name: { type: 'string' },
          tckn: { type: 'string' },
          position: { type: 'string' },
          hire_date: { type: 'string' },
          gross_salary: { type: 'number' },
          sgk_days: { type: 'number' },
          belge_turu: { type: 'string' },
          incentive_5510: { type: 'boolean' }
        }
      }
    },
    notes: { type: 'string' }
  },
  required: ['employees']
};

function normalizeRows(data) {
  const raw = Array.isArray(data)
    ? data
    : Array.isArray(data?.employees)
      ? data.employees
      : [];
  const seen = new Set();
  return raw
    .map((r) => {
      const incentive = typeof r.incentive_5510 === 'boolean'
        ? r.incentive_5510
        : /5510$/.test(String(r.belge_turu || '').replace(/\s/g, ''));
      return {
        full_name: cleanText(r.full_name),
        tckn: String(r.tckn || '').replace(/\D/g, ''),
        position: cleanText(r.position),
        hire_date: cleanDate(r.hire_date),
        gross_salary: toNumber(r.gross_salary) ?? 0,
        sgk_days: toNumber(r.sgk_days) ?? 0,
        incentive_5510: incentive
      };
    })
    .filter((r) => {
      if (!r.full_name) return false;
      if (r.tckn) {
        if (seen.has(r.tckn)) return false;
        seen.add(r.tckn);
      }
      return true;
    })
    .slice(0, 500);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const kotaAsildi = await yapayZekaKotasi(base44, user);
    if (kotaAsildi) return kotaAsildi;

    const body = await req.json().catch(() => ({}));
    const company_id = body.company_id;
    const file_uri = body.file_uri;
    const file_name = cleanText(body.file_name);
    if (!company_id || !file_uri) {
      return Response.json({ error: 'company_id and file_uri are required' }, { status: 400 });
    }

    const company = await base44.entities.Company.get(company_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!company) return Response.json({ error: 'Not found' }, { status: 404 });

    const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
      file_uri,
      expires_in: 900
    });

    const ext = file_name.toLowerCase().split('.').pop();
    let data = null;

    if (ext === 'csv' || ext === 'xlsx') {
      const extracted = await base44.asServiceRole.integrations.Core.ExtractDataFromUploadedFile({
        file_url: signed_url,
        json_schema: RESPONSE_SCHEMA
      });
      if (extracted?.status !== 'success') {
        return Response.json(
          { error: 'Extraction failed', details: extracted?.details || 'Unreadable file' },
          { status: 422 }
        );
      }
      data = extracted.output;
    } else {
      const prompt = [
        'You are a Turkish payroll extraction engine. Read the attached SGK Hizmet Listesi (screen name "SGK Hizmet Listesi", also called Sigortalı Hizmet Listesi / Aylık Prim ve Hizmet Belgesi) and return every insured employee row for the workplace on the document.',
        '',
        'For each employee row return:',
        '- full_name: "Adı Soyadı" exactly as printed (name first, surname after).',
        '- tckn: the 11-digit T.C. Kimlik No, digits only, no spaces or dots. Empty string when not printed.',
        '- position: the job title / meslek / görev text of the row. Empty string when not printed.',
        '- hire_date: "İşe Giriş Tarihi" in ISO format YYYY-MM-DD (Turkish dates are day.month.year). Empty string when not printed.',
        '- gross_salary: the row total of "Kazanç" / prime esas kazanç in TL as a plain decimal number with a dot decimal separator, no currency symbol and no thousand separators (Turkish "12.345,67" becomes 12345.67).',
        '- sgk_days: "Gün" / prim gün sayısı as a plain number.',
        '- belge_turu: the "Belge Türü" code of the row as printed (for example 05510, 15510, 25510, 00011).',
        '- incentive_5510: true when the row\'s belge türü is one of the 5510 numbered incentive codes (a 5-digit code ending in 5510), otherwise false.',
        '',
        'Rules:',
        '- One object per insured person. When the same person appears on several rows (several belge türü), merge them into one object, sum gross_salary and sgk_days, and keep incentive_5510 true if any of those rows is a 5510 code.',
        '- Skip header rows, workplace/total/summary rows and signature blocks.',
        '- Never invent a person or a value. If the file is not an SGK hizmet listesi, return an empty employees array.',
        '- notes: one short Turkish sentence about unreadable or skipped parts, or an empty string.'
      ].join('\n');

      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        file_urls: [signed_url],
        response_json_schema: RESPONSE_SCHEMA
      });
      data = typeof result === 'string' ? JSON.parse(result) : result;
    }

    const employees = normalizeRows(data);
    return Response.json({
      employees,
      company: { id: company.id, name: company.name }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}