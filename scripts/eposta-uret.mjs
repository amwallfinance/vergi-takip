// sema/epostalar/*.html (MJML) → supabase/functions/_shared/sablonlar.json
// Her şablon: { subject (mj-title), html }. {{degisken}} yer tutucuları gönderimde doldurulur.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mjml2html from 'mjml';

const kok = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dizin = path.join(kok, 'sema/epostalar');
const cikti = {};
for (const dosya of readdirSync(dizin).filter((f) => f.endsWith('.html')).sort()) {
  let kaynak = readFileSync(path.join(dizin, dosya), 'utf8');
  // Base44 medya adresindeki logo yerine ayarlardaki logo kullanılır (yoksa eski adres)
  kaynak = kaynak.replace(/src="(https:\/\/media\.base44\.com[^"]+)"/g, 'src="{{_logo_url}}"');
  const mjmlMi = kaynak.trimStart().startsWith('<mjml');
  const baslik = (kaynak.match(/<(?:mj-)?title>([\s\S]*?)<\/(?:mj-)?title>/) || [])[1]?.trim() || '';
  let html = kaynak;
  if (mjmlMi) {
    const sonuc = mjml2html(kaynak, { validationLevel: 'soft', minify: false });
    html = sonuc.html;
    if (sonuc.errors?.length) console.warn(dosya, sonuc.errors.map((e) => e.formattedMessage).join('\n'));
  }
  cikti[path.basename(dosya, '.html')] = { subject: baslik, html };
}
writeFileSync(path.join(kok, 'supabase/functions/_shared/sablonlar.json'), JSON.stringify(cikti, null, 1));
console.log('şablonlar:', Object.keys(cikti).join(', '));
