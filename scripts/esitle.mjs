// src/api/varlikCekirdek.js ve varliklar.json dosyalarını Edge Functions'a kopyalar.
// Varlık şeması değiştiğinde: npm run sema && npm run esitle
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const kok = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
for (const f of ['varlikCekirdek.js', 'varliklar.json']) {
  copyFileSync(path.join(kok, 'src/api', f), path.join(kok, 'supabase/functions/_shared', f));
  console.log('kopyalandı:', f);
}
