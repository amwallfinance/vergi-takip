// Base44 "Core" entegrasyonlarının karşılıkları
//   SendEmail                   → Resend (RESEND_API_KEY, EPOSTA_GONDEREN); template_name ile sablonlar.json
//   CreateFileSignedUrl         → Supabase Storage imzalı adres
//   ExtractDataFromUploadedFile → CSV/Excel doğrudan okunur; PDF/görsel ve serbest biçimler Claude ile (ANTHROPIC_API_KEY)
//   InvokeLLM                   → Claude API
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as XLSX from 'npm:xlsx@0.18.5';
import sablonlar from './sablonlar.json' with { type: 'json' };

function servis() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function htmlKacis(s: string) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function doldur(metin: string, degiskenler: Record<string, unknown>, kacis: boolean) {
  return metin.replace(/{{\s*([\w.]+)\s*}}/g, (_, ad) => {
    const v = degiskenler[ad];
    const s = v == null ? '' : String(v);
    return kacis ? htmlKacis(s) : s;
  });
}

let logoOnbellek: string | null = null;
async function sirketLogosu() {
  if (logoOnbellek !== null) return logoOnbellek;
  try {
    const { data } = await servis().from('settings').select('logo_url').order('created_date', { ascending: false }).limit(1);
    logoOnbellek = (data && data[0]?.logo_url) || Deno.env.get('EPOSTA_LOGO_URL') || '';
  } catch {
    logoOnbellek = Deno.env.get('EPOSTA_LOGO_URL') || '';
  }
  return logoOnbellek;
}

async function SendEmail({ to, subject, body, from_name, html, template_name, variables }: {
  to: string | string[]; subject?: string; body?: string; from_name?: string; html?: string;
  template_name?: string; variables?: Record<string, unknown>; category?: string;
}) {
  const anahtar = Deno.env.get('RESEND_API_KEY');
  if (!anahtar) throw new Error('E-posta gönderimi yapılandırılmamış (RESEND_API_KEY)');
  const gonderen = Deno.env.get('EPOSTA_GONDEREN') || 'Vergi Takip <vergi@amwall.net>';
  const adres = gonderen.includes('<') ? gonderen.slice(gonderen.indexOf('<')) : `<${gonderen}>`;
  const from = from_name ? `${from_name} ${adres}` : gonderen;

  let konu = subject || '';
  let govdeHtml = html || '';
  let metin = body || '';
  if (template_name) {
    const s = (sablonlar as Record<string, { subject: string; html: string }>)[template_name];
    if (!s) throw new Error(`E-posta şablonu bulunamadı: ${template_name}`);
    const d = { ...(variables || {}), _logo_url: await sirketLogosu() };
    konu = subject || doldur(s.subject, d, false);
    govdeHtml = doldur(s.html, d, true);
    if (!d._logo_url) govdeHtml = govdeHtml.replace(/<img[^>]*src=""[^>]*>/g, '');
    metin = metin || konu;
  }
  if (!govdeHtml) {
    govdeHtml = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6">${htmlKacis(metin).replace(/\n/g, '<br>')}</div>`;
  }
  const y = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      subject: konu,
      text: metin,
      html: govdeHtml,
      // Yanıtlar şirketin gerçek adresine gider (gönderen adres yalnızca doğrulanmış alan adından)
      ...(Deno.env.get('EPOSTA_YANIT') ? { reply_to: Deno.env.get('EPOSTA_YANIT') } : {}),
    }),
  });
  if (!y.ok) throw new Error(`E-posta gönderilemedi: ${y.status} ${await y.text()}`);
  return await y.json();
}

function uriCoz(fileUri: string) {
  const uri = String(fileUri || '');
  const kova = uri.includes('/') ? uri.split('/')[0] : 'ozel';
  const yol = uri.includes('/') ? uri.slice(kova.length + 1) : uri;
  return { kova, yol };
}

async function CreateFileSignedUrl({ file_uri, expires_in = 300 }: { file_uri: string; expires_in?: number }) {
  const { kova, yol } = uriCoz(file_uri);
  const { data, error } = await servis().storage.from(kova).createSignedUrl(yol, Number(expires_in) || 300);
  if (error) throw new Error(error.message);
  return { signed_url: data.signedUrl };
}

function base64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function claude(icerik: unknown[], sema?: Record<string, unknown>) {
  const anahtar = Deno.env.get('ANTHROPIC_API_KEY');
  if (!anahtar) throw new Error('Yapay zekâ yapılandırılmamış (ANTHROPIC_API_KEY)');
  const istek: Record<string, unknown> = {
    model: Deno.env.get('LLM_MODEL') || 'claude-sonnet-5-5',
    max_tokens: 32000,
    messages: [{ role: 'user', content: icerik }],
  };
  if (sema) {
    istek.tools = [{ name: 'sonuc', description: 'Return the extracted data in this structure.', input_schema: { type: 'object', ...sema } }];
    istek.tool_choice = { type: 'tool', name: 'sonuc' };
  }
  const y = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': anahtar, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(istek),
  });
  const j = await y.json();
  if (!y.ok) throw new Error(`Yapay zekâ isteği başarısız: ${j?.error?.message || y.status}`);
  if (sema) {
    const arac = (j.content || []).find((b: any) => b.type === 'tool_use');
    if (!arac) throw new Error('Yapay zekâ yapılandırılmış yanıt döndürmedi');
    return arac.input;
  }
  return (j.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
}

async function InvokeLLM({ prompt, response_json_schema }: { prompt: string; response_json_schema?: Record<string, unknown> }) {
  return await claude([{ type: 'text', text: prompt }], response_json_schema);
}

// --- tablo dosyalarını doğrudan okuma (yapay zekâ gerekmeden) ---
const norm = (s: unknown) => String(s ?? '').toLocaleLowerCase('tr').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function sutunEsle(baslik: string, alan: string, aciklama: string) {
  const b = norm(baslik);
  if (!b) return false;
  const adaylar: Record<string, string[]> = {
    tc_no: ['tc', 'tc no', 'tckn', 'kimlik', 'tc kimlik', 'personel no', 'sicil', 'id', 'kart no', 'employee code'],
    date: ['tarih', 'date', 'gun', 'day'],
    check_in: ['giris', 'check in', 'in', 'giris saati', 'ilk giris', 'baslangic'],
    check_out: ['cikis', 'check out', 'out', 'cikis saati', 'son cikis', 'bitis'],
  };
  const liste = adaylar[alan] || [norm(alan), ...norm(aciklama).split(' ').slice(0, 2)];
  return liste.some((a) => b === a || b.startsWith(a + ' ') || b.endsWith(' ' + a) || b.includes(a + ' ') || b === a.replace(/ /g, ''));
}

function tablodanOku(satirlar: unknown[][], sema: any) {
  const alanlar = Object.keys(sema?.properties || {});
  for (let h = 0; h < Math.min(10, satirlar.length); h++) {
    const baslik = (satirlar[h] || []).map((x) => String(x ?? ''));
    const esleme: Record<string, number> = {};
    for (const alan of alanlar) {
      const i = baslik.findIndex((b) => sutunEsle(b, alan, sema.properties[alan]?.description || ''));
      if (i >= 0) esleme[alan] = i;
    }
    const gerekli: string[] = sema?.required || alanlar;
    if (gerekli.every((g) => g in esleme)) {
      const rows = [];
      for (const s of satirlar.slice(h + 1)) {
        if (!s || !s.some((x) => String(x ?? '').trim())) continue;
        const r: Record<string, unknown> = {};
        for (const [alan, i] of Object.entries(esleme)) r[alan] = s[i] instanceof Date ? (s[i] as Date).toISOString() : s[i];
        rows.push(r);
      }
      return rows;
    }
  }
  return null;
}

async function ExtractDataFromUploadedFile({ file_url, json_schema }: { file_url: string; json_schema: Record<string, unknown> }) {
  try {
    const y = await fetch(file_url);
    if (!y.ok) return { status: 'error', details: `Dosya indirilemedi (${y.status})` };
    const tur = (y.headers.get('content-type') || '').split(';')[0].trim();
    const bayt = new Uint8Array(await y.arrayBuffer());
    const adres = file_url.split('?')[0].toLowerCase();
    const tabloMu = /\.(xlsx|xls|csv|ods)$/.test(adres) || /spreadsheet|excel|csv/.test(tur);

    if (tabloMu) {
      const kitap = XLSX.read(bayt, { type: 'array', cellDates: true, raw: false });
      const sayfa = kitap.Sheets[kitap.SheetNames[0]];
      const satirlar = XLSX.utils.sheet_to_json(sayfa, { header: 1, defval: '', raw: false, dateNF: 'yyyy-mm-dd' }) as unknown[][];
      const dogrudan = tablodanOku(satirlar, json_schema);
      if (dogrudan && dogrudan.length) return { status: 'success', output: dogrudan };
      // Başlıklar tanınmadıysa yapay zekâ ile
      const csv = XLSX.utils.sheet_to_csv(sayfa).split('\n').slice(0, 1500).join('\n');
      const sonuc = await claude(
        [{ type: 'text', text: `Extract every data row from this spreadsheet (CSV below) into the "rows" array.\n\n${csv}` }],
        { properties: { rows: { type: 'array', items: json_schema } }, required: ['rows'] },
      );
      return { status: 'success', output: sonuc };
    }

    const blok = tur.startsWith('image/')
      ? { type: 'image', source: { type: 'base64', media_type: tur, data: base64(bayt) } }
      : { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: base64(bayt) } };
    const sonuc = await claude(
      [blok, { type: 'text', text: 'Extract every data row from this document into the "rows" array.' }],
      { properties: { rows: { type: 'array', items: json_schema } }, required: ['rows'] },
    );
    return { status: 'success', output: sonuc };
  } catch (e) {
    return { status: 'error', details: (e as Error).message };
  }
}

export const core: Record<string, any> = new Proxy(
  { SendEmail, CreateFileSignedUrl, ExtractDataFromUploadedFile, InvokeLLM } as Record<string, any>,
  {
    get(hedef, ad: string) {
      if (ad in hedef) return hedef[ad];
      return async () => { throw new Error(`Desteklenmeyen entegrasyon: Core.${ad}`); };
    },
  },
);
