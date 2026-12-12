#!/usr/bin/env node
/**
 * Base44 → Supabase veri taşıma aracı
 *
 * Vergi Takip: tüm varlıkları, kullanıcıları ve yüklenmiş dosyaları (genel ve özel) Base44'ten okuyup Supabase'e yazar.
 * Kayıt kimlikleri (id) korunur, böylece kayıtlar arasındaki bağlantılar (sirket_id, yevmiye_id …) bozulmaz.
 * Tekrar çalıştırılabilir: mevcut kayıtlar güncellenir (upsert), çift kayıt oluşmaz.
 *
 * Kullanım (proje klasöründe):
 *   1) .env.tasima dosyasını doldurun (bkz. .env.tasima.ornek)
 *   2) npm run tasi -- --kuru          # yalnızca okur, sayıları gösterir, yerel JSON yedeği alır
 *   3) npm run tasi                    # gerçek taşıma
 *
 * Seçenekler:
 *   --kuru               Supabase'e hiçbir şey yazmaz
 *   --dosyalari-atla     Base44'te barındırılan dosyaları kopyalamaz (bağlantılar olduğu gibi kalır)
 *   --yalniz=A,B         Yalnızca belirtilen varlıklar (ör. --yalniz=Sirket,Fatura)
 *   --haric=A,B          Belirtilen varlıklar taşınmaz (ör. --haric=BorcKaydi,DenetimKaydi)
 *   --kaynak=klasor      Base44 yerine önceden alınmış JSON yedek klasöründen oku
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const KOK = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const META = JSON.parse(fs.readFileSync(path.join(KOK, 'src/api/varliklar.json'), 'utf8'));
const SISTEM = ['id', 'created_date', 'updated_date', 'created_by', 'created_by_id'];
// Base44'ün iç alanları — taşınmaz
const IC_ALANLAR = new Set(['app_id', 'is_sample', 'is_deleted', 'deleted_date', 'environment', 'entity_name', '_id', '__v']);
const DOSYA_KALIBI = /^https?:\/\/[^\s"']*(base44|supabase\.co\/storage\/v1\/object\/public\/base44)[^\s"']*$/i;

// ---------------------------------------------------------------- yardımcılar
export function donustur(deger, tip) {
  if (deger === undefined) return undefined;
  if (deger === null) return null;
  switch (tip) {
    case 'numeric': {
      if (deger === '') return null;
      if (typeof deger === 'number') return Number.isFinite(deger) ? deger : null;
      if (typeof deger === 'boolean') return deger ? 1 : 0;
      const n = Number(String(deger).replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    }
    case 'boolean':
      if (deger === '') return null;
      if (typeof deger === 'string') return deger === 'true' || deger === '1';
      return Boolean(deger);
    case 'jsonb':
      return deger;
    default:
      return typeof deger === 'object' ? JSON.stringify(deger) : String(deger);
  }
}

function zaman(v) {
  if (!v) return undefined;
  // Base44 zaman damgaları UTC'dir ama çoğu zaman 'Z' eki olmadan gelir ("2025-04-01T08:00:00.123000")
  let metin = String(v);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(metin)) metin += 'Z';
  const d = new Date(metin);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Base44 kaydını Supabase satırına çevirir */
export function satiraCevir(ad, kayit) {
  const m = META[ad];
  const satir = { _extra: {} };
  for (const [k, v] of Object.entries(kayit)) {
    if (v === undefined || IC_ALANLAR.has(k)) continue;
    if (k === 'created_date' || k === 'updated_date') { const z = zaman(v); if (z) satir[k] = z; continue; }
    if (SISTEM.includes(k)) { satir[k] = v == null ? null : String(v); continue; }
    if (k in m.kolonlar) satir[k] = donustur(v, m.kolonlar[k]);
    else satir._extra[k] = v;
  }
  return satir;
}

function dosyaBul(deger, kume) {
  if (typeof deger === 'string') { if (DOSYA_KALIBI.test(deger)) kume.add(deger); return; }
  if (Array.isArray(deger)) { deger.forEach((x) => dosyaBul(x, kume)); return; }
  if (deger && typeof deger === 'object') Object.values(deger).forEach((x) => dosyaBul(x, kume));
}

function dosyaDegistir(deger, harita) {
  if (typeof deger === 'string') return harita.get(deger) || deger;
  if (Array.isArray(deger)) return deger.map((x) => dosyaDegistir(x, harita));
  if (deger && typeof deger === 'object') return Object.fromEntries(Object.entries(deger).map(([k, v]) => [k, dosyaDegistir(v, harita)]));
  return deger;
}

const dizi = (x) => (Array.isArray(x) ? x : Array.isArray(x?.items) ? x.items : []);

// Özel dosya alanları: Base44'te file_uri olarak saklanır, imzalı adresle indirilir, Supabase'de "ozel/<yol>" olur
const OZEL_ALANLAR = ['file_uri', 'attachment_uri'];

// ---------------------------------------------------------------- kaynaklar
export async function base44Kaynagi({ appId, token, serverUrl }) {
  const { createClient } = await import('@base44/sdk');
  const b44 = createClient({ appId, token, serverUrl: serverUrl || undefined, requiresAuth: false });
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

  // Base44 dakikada ~70 liste isteğine izin verir: 429 gelirse belirtilen süre kadar bekleyip yeniden dene
  async function dene(is, etiket) {
    for (let deneme = 1; ; deneme++) {
      try {
        return await is();
      } catch (e) {
        const mesaj = String(e?.message || e);
        const durum = e?.status || e?.response?.status;
        if ((durum === 429 || /rate limit/i.test(mesaj)) && deneme <= 8) {
          const sn = Number((mesaj.match(/retry after (\d+)/i) || [])[1] || 15);
          console.log(`     (${etiket}: Base44 hız sınırı, ${sn + 2} sn bekleniyor)`);
          await bekle((sn + 2) * 1000);
          continue;
        }
        throw e;
      }
    }
  }

  return {
    async imzaliAdres(fileUri) {
      const y = await dene(() => b44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 600 }), 'dosya');
      return y?.signed_url || y?.data?.signed_url;
    },
    async oku(ad) {
      if (ad === 'User') {
        // Kullanıcı listesi yalnızca uygulama ortaklarına açık; admin için uygulamanın kendi
        // davetSistemi fonksiyonu (list_users) servis yetkisiyle listeyi döndürür.
        try {
          return dizi(await dene(() => b44.entities.User.list('created_date', 5000), ad));
        } catch (e) {
          if (!/permission|collaborator|403/i.test(String(e?.message || e))) throw e;
          const y = await dene(() => b44.functions.invoke('manageAppUsers', { action: 'list' }), ad);
          const kullanicilar = y?.data?.users;
          if (!Array.isArray(kullanicilar)) throw new Error('Kullanıcı listesi alınamadı (manageAppUsers list)');
          return kullanicilar;
        }
      }
      const hepsi = [];
      const sayfa = 500;
      for (let skip = 0; ; skip += sayfa) {
        const parca = dizi(await dene(() => b44.entities[ad].list('created_date', sayfa, skip), ad));
        hepsi.push(...parca);
        if (parca.length < sayfa) break;
        await bekle(1000);
      }
      await bekle(900); // hız sınırının altında kal
      return hepsi;
    },
  };
}

export function klasorKaynagi(klasor) {
  return {
    async oku(ad) {
      const f = path.join(klasor, `${ad}.json`);
      return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
    },
  };
}

// ---------------------------------------------------------------- taşıma
export async function tasi({ kaynak, supabase, kuru = false, dosyalariAtla = false, yalniz = null, haric = [], yedekKlasoru = null, log = console.log }) {
  const adlar = Object.keys(META).filter((a) => (!yalniz || yalniz.includes(a)) && !haric.includes(a));
  if (haric.length) log(`Taşınmayacak: ${haric.join(', ')}`);
  const veriler = {};
  const rapor = [];

  log(`\n1/4  Base44'ten okunuyor (${adlar.length} varlık)…`);
  for (const ad of adlar) {
    try {
      veriler[ad] = await kaynak.oku(ad);
      log(`     ${ad.padEnd(24)} ${String(veriler[ad].length).padStart(6)} kayıt`);
    } catch (e) {
      veriler[ad] = null;
      log(`  !  ${ad.padEnd(24)} okunamadı: ${e.message}`);
    }
    if (yedekKlasoru && veriler[ad]) {
      fs.mkdirSync(yedekKlasoru, { recursive: true });
      fs.writeFileSync(path.join(yedekKlasoru, `${ad}.json`), JSON.stringify(veriler[ad], null, 1));
    }
  }

  // dosyalar
  const harita = new Map();
  const dosyalar = new Set();
  for (const ad of adlar) for (const k of veriler[ad] || []) dosyaBul(k, dosyalar);
  log(`\n2/4  Base44'te barındırılan dosya bağlantısı: ${dosyalar.size}`);
  if (!kuru && !dosyalariAtla && dosyalar.size) {
    let i = 0, basarisiz = 0;
    for (const url of dosyalar) {
      i++;
      try {
        const y = await fetch(url);
        if (!y.ok) throw new Error(`HTTP ${y.status}`);
        const ham = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'dosya');
        const ad = ham.normalize('NFKD').replace(/[^\w.-]+/g, '_').slice(-100);
        const yol = `tasinan/${crypto.createHash('sha1').update(url).digest('hex').slice(0, 16)}-${ad}`;
        const govde = new Uint8Array(await y.arrayBuffer());
        const { error } = await supabase.storage.from('genel').upload(yol, govde, {
          contentType: y.headers.get('content-type') || 'application/octet-stream', upsert: true,
        });
        if (error) throw new Error(error.message);
        harita.set(url, supabase.storage.from('genel').getPublicUrl(yol).data.publicUrl);
      } catch (e) {
        basarisiz++;
        log(`  !  dosya kopyalanamadı (${e.message}): ${url}`);
      }
      if (i % 25 === 0) log(`     ${i}/${dosyalar.size}`);
    }
    log(`     kopyalanan: ${harita.size}, başarısız: ${basarisiz}`);
  }

  // özel dosyalar (personel belgeleri, talep ekleri)
  const ozel = new Set();
  for (const ad of adlar) for (const k of veriler[ad] || []) for (const a of OZEL_ALANLAR) {
    const v = k?.[a];
    if (typeof v === 'string' && v && !v.startsWith('ozel/')) ozel.add(v);
  }
  log(`     özel dosya (file_uri): ${ozel.size}`);
  if (!kuru && !dosyalariAtla && ozel.size && kaynak.imzaliAdres) {
    let basarisiz = 0;
    for (const uri of ozel) {
      try {
        const adres = await kaynak.imzaliAdres(uri);
        if (!adres) throw new Error('imzalı adres alınamadı');
        const y = await fetch(adres);
        if (!y.ok) throw new Error(`HTTP ${y.status}`);
        const ad = decodeURIComponent(String(uri).split('/').pop() || 'dosya').normalize('NFKD').replace(/[^\w.-]+/g, '_').slice(-100);
        const yol = `tasinan/${crypto.createHash('sha1').update(uri).digest('hex').slice(0, 16)}-${ad}`;
        const { error } = await supabase.storage.from('ozel').upload(yol, new Uint8Array(await y.arrayBuffer()), {
          contentType: y.headers.get('content-type') || 'application/octet-stream', upsert: true,
        });
        if (error) throw new Error(error.message);
        harita.set(uri, `ozel/${yol}`);
      } catch (e) {
        basarisiz++;
        log(`  !  özel dosya kopyalanamadı (${e.message}): ${uri}`);
      }
    }
    log(`     özel dosya kopyalanan: ${ozel.size - basarisiz}, başarısız: ${basarisiz}`);
  }

  log(`\n3/4  Supabase'e yazılıyor${kuru ? ' (KURU ÇALIŞMA — yazılmıyor)' : ''}…`);
  // önce kullanıcılar (app_user), sonra diğer tablolar
  const sira = adlar.includes('User') ? ['User', ...adlar.filter((a) => a !== 'User')] : adlar;
  for (const ad of sira) {
    const kayitlar = veriler[ad];
    if (!kayitlar) { rapor.push({ ad, kaynak: 'HATA', hedef: '-' }); continue; }
    const tablo = META[ad].tablo;
    let satirlar = kayitlar.map((k) => satiraCevir(ad, dosyaDegistir(k, harita)));
    if (ad === 'User') {
      satirlar = satirlar.filter((s) => s.email).map((s) => {
        s.email = String(s.email).toLowerCase();
        s.aktif = true;
        s.disabled = s.disabled === true; // Base44 null döndürebilir; sütun boş olamaz
        // Base44'te rol boşsa varsayılan "accountant" idi (taşınan hesaplar AMWAL ekibi)
        s.role = ['admin', 'accountant', 'client'].includes(s.role) ? s.role : 'accountant';
        delete s.created_by; delete s.created_by_id;
        return s;
      });
    }
    if (!kuru) {
      for (let i = 0; i < satirlar.length; i += 500) {
        const { error } = await supabase.from(tablo).upsert(satirlar.slice(i, i + 500), {
          onConflict: ad === 'User' ? 'email' : 'id',
          defaultToNull: false, // eksik alanlar için kolon varsayılanı kullanılsın
        });
        if (error) throw new Error(`${ad} yazılamadı: ${error.message}`);
      }
    }
    let hedef = '-';
    if (!kuru) {
      const { count, error } = await supabase.from(tablo).select('id', { count: 'exact', head: true });
      hedef = error ? 'HATA' : count;
    }
    rapor.push({ ad, kaynak: kayitlar.length, hedef });
  }

  // auth kullanıcıları
  log(`\n4/4  Giriş hesapları (Supabase Auth)…`);
  const kullanicilar = (veriler.User || []).filter((u) => u.email);
  let olusan = 0, mevcut = 0;
  if (!kuru) {
    for (const u of kullanicilar) {
      const { error } = await supabase.auth.admin.createUser({
        email: String(u.email).toLowerCase(),
        email_confirm: true,
        user_metadata: { full_name: u.full_name || '' },
      });
      if (!error) olusan++;
      else if (/already|registered|exists/i.test(error.message)) mevcut++;
      else log(`  !  ${u.email}: ${error.message}`);
    }
  }
  log(`     oluşturulan: ${olusan}, zaten var: ${mevcut}${kuru ? ` (kuru: ${kullanicilar.length} kullanıcı)` : ''}`);

  log('\nÖzet:');
  log('  Varlık                    Base44   Supabase');
  for (const r of rapor) {
    const uyari = !kuru && typeof r.hedef === 'number' && r.hedef < r.kaynak ? '  ← EKSİK' : '';
    log(`  ${r.ad.padEnd(24)} ${String(r.kaynak).padStart(7)} ${String(r.hedef).padStart(10)}${uyari}`);
  }
  return { rapor, dosyaSayisi: dosyalar.size, kopyalanan: harita.size };
}

// ---------------------------------------------------------------- komut satırı
function envOku(dosya) {
  if (!fs.existsSync(dosya)) return;
  for (const satir of fs.readFileSync(dosya, 'utf8').split(/\r?\n/)) {
    const m = satir.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  envOku(path.join(KOK, '.env.tasima'));
  const arg = (ad) => process.argv.find((a) => a === `--${ad}` || a.startsWith(`--${ad}=`));
  const deger = (ad) => arg(ad)?.split('=').slice(1).join('=');
  const kuru = !!arg('kuru');
  const eksik = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].filter((k) => !process.env[k] && !kuru);
  if (!deger('kaynak')) eksik.push(...['BASE44_APP_ID', 'BASE44_TOKEN'].filter((k) => !process.env[k]));
  if (eksik.length) {
    console.error(`Eksik ayar: ${eksik.join(', ')} — .env.tasima dosyasını doldurun (bkz. .env.tasima.ornek)`);
    process.exit(1);
  }
  const kaynak = deger('kaynak')
    ? klasorKaynagi(deger('kaynak'))
    : await base44Kaynagi({ appId: process.env.BASE44_APP_ID, token: process.env.BASE44_TOKEN, serverUrl: process.env.BASE44_SERVER_URL });
  let supabase = null;
  if (!kuru) {
    const { createClient } = await import('@supabase/supabase-js');
    supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  }
  const damga = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  try {
    await tasi({
      kaynak, supabase, kuru,
      dosyalariAtla: !!arg('dosyalari-atla'),
      yalniz: deger('yalniz') ? deger('yalniz').split(',') : null,
      haric: deger('haric') ? deger('haric').split(',').map((x) => x.trim()).filter(Boolean) : [],
      // GitHub Actions'ta (--yedeksiz) müşteri verisinin kopyası diske/çıktıya yazılmaz
      yedekKlasoru: deger('kaynak') || arg('yedeksiz') ? null : path.join(KOK, 'tasima-yedek', damga),
    });
    console.log(kuru ? '\nKuru çalışma tamamlandı (Supabase\'e hiçbir şey yazılmadı).' : '\nTaşıma tamamlandı.');
  } catch (e) {
    console.error('\nTAŞIMA DURDU:', e.message);
    process.exit(1);
  }
}
