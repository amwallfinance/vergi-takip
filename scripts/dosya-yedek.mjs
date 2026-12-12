// Supabase Storage'daki tüm dosyaları (tüm bucket'lar) yerel bir klasöre indirir — yedek için.
// Kullanım: SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/dosya-yedek.mjs <hedef-klasör>
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs/promises';
import path from 'node:path';

const hedef = process.argv[2] || 'yedek/dosyalar';
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function listele(bucket, onek = '') {
  const sonuc = [];
  for (let ofset = 0; ; ofset += 1000) {
    const { data, error } = await sb.storage.from(bucket).list(onek, { limit: 1000, offset: ofset });
    if (error) throw error;
    for (const o of data) {
      const yol = onek ? `${onek}/${o.name}` : o.name;
      if (o.id === null) sonuc.push(...(await listele(bucket, yol))); // klasör
      else sonuc.push(yol);
    }
    if (data.length < 1000) break;
  }
  return sonuc;
}

const { data: bucketlar, error } = await sb.storage.listBuckets();
if (error) throw error;
let toplam = 0, hata = 0;
for (const b of bucketlar) {
  const yollar = await listele(b.id);
  console.log(`${b.id}: ${yollar.length} dosya`);
  for (const yol of yollar) {
    const { data, error: e } = await sb.storage.from(b.id).download(yol);
    if (e) { hata++; console.log(`  ! ${yol}: ${e.message}`); continue; }
    const dosya = path.join(hedef, b.id, yol);
    await fs.mkdir(path.dirname(dosya), { recursive: true });
    await fs.writeFile(dosya, Buffer.from(await data.arrayBuffer()));
    toplam++;
  }
}
console.log(`İndirilen: ${toplam}, başarısız: ${hata}`);
if (hata) process.exit(1);
