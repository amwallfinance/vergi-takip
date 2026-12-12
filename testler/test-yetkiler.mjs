// Müşteri kapsamı ve veri katmanı testleri (yerel Postgres + mini PostgREST)
import { createClient } from '@supabase/supabase-js';
import { fakeFetch, kapat, sorgular } from './mini-postgrest.mjs';
import { varlikFabrikasi } from '../src/api/varlikCekirdek.js';
import fs from 'node:fs';

const meta = JSON.parse(fs.readFileSync(new URL('../src/api/varliklar.json', import.meta.url), 'utf8'));
const istemci = (tok) => createClient('http://test.local', 'anon', { global: { fetch: fakeFetch, headers: { Authorization: `Bearer ${tok}` } }, auth: { persistSession: false } });
const v = (tok) => varlikFabrikasi(() => istemci(tok), meta);
const admin = v('11111111-1111-1111-1111-111111111111');
const muhasebe = v('22222222-2222-2222-2222-222222222222');
const m1 = v('33333333-3333-3333-3333-333333333333');
const m2 = v('44444444-4444-4444-4444-444444444444');
const servis = v('servis');

let hata = 0;
const esit = (ad, a, b) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) hata++;
  console.log(ok ? '✓' : '✗', ad, ok ? '' : `\n   beklenen ${JSON.stringify(b)}\n   gelen    ${JSON.stringify(a)}`);
};
const reddedilir = async (ad, fn) => {
  try { const r = await fn(); esit(ad, r === null || r === undefined ? 'sessiz' : 'izin verildi', 'reddedildi'); }
  catch (e) { esit(ad, e.status >= 400, true); }
};
const say = async (V, ad, q = {}) => V[ad].count(q);

const kullanicilar = await servis.User.filter({}, 'email', 10);
const id = Object.fromEntries(kullanicilar.map((u) => [u.email.split('@')[0], u.id]));
esit('yeni kayıt varsayılan rolü client', kullanicilar.filter((u) => u.email.startsWith('musteri')).map((u) => u.role), ['client', 'client']);

// --- AMWAL ekibinin eklediği şirket (Base44'ten taşınan gibi)
const ekipSirketi = await muhasebe.Company.create({ name: 'AMWAL Müşterisi A.Ş.', vkn: '1111111111' });
// --- müşterilerin kendi şirketleri
const s1 = await m1.Company.create({ name: 'Müşteri1 Ltd', vkn: '2222222222', created_by_id: id.musteri2, assigned_accountant: id.muhasebe });
esit('müşteri: şirket sahibi zorla kendisi olur', s1.created_by_id, id.musteri1);
esit('müşteri: kendini muhasebeci atayamaz', s1.assigned_accountant ?? null, null);
const s2 = await m2.Company.create({ name: 'Müşteri2 Ltd', vkn: '3333333333' });

esit('müşteri1 yalnızca kendi şirketini görür', (await m1.Company.list()).map((c) => c.name), ['Müşteri1 Ltd']);
esit('müşteri2 yalnızca kendi şirketini görür', (await m2.Company.list()).map((c) => c.name), ['Müşteri2 Ltd']);
esit('muhasebeci tüm şirketleri görür', await say(muhasebe, 'Company'), 3);
esit('admin tüm şirketleri görür', await say(admin, 'Company'), 3);
await reddedilir('müşteri başkasının şirketini güncelleyemez', () => m1.Company.update(s2.id, { name: 'x' }));
esit('başkasının şirketi değişmedi', (await admin.Company.filter({ id: s2.id }, 'name', 1))[0].name, 'Müşteri2 Ltd');
await reddedilir('müşteri şirket sahibini değiştiremez', () => m1.Company.update(s1.id, { created_by_id: id.musteri2 }));
esit('müşteri kendi şirketini günceller', (await m1.Company.update(s1.id, { notes: 'not' })).notes, 'not');

// --- şirkete bağlı kayıtlar
const td1 = await m1.TaxDocument.create({ company: s1.id, doc_type: 'kdv', period_year: 2026, period_month: 11, status: 'pending' });
await m2.TaxDocument.create({ company: s2.id, doc_type: 'kdv', period_year: 2026, period_month: 11 });
await muhasebe.TaxDocument.create({ company: ekipSirketi.id, doc_type: 'muhtasar', period_year: 2026, period_month: 11 });
esit('müşteri1 yalnızca kendi beyannamesini görür', await say(m1, 'TaxDocument'), 1);
esit('muhasebeci tüm beyannameleri görür', await say(muhasebe, 'TaxDocument'), 3);
await reddedilir('müşteri başkasının şirketine beyanname ekleyemez', () => m1.TaxDocument.create({ company: s2.id, doc_type: 'kdv' }));
await reddedilir('müşteri ekip şirketine kayıt ekleyemez', () => m1.Employee.create({ company: ekipSirketi.id, full_name: 'x' }));
esit('müşteri kendi şirketine personel ekler', !!(await m1.Employee.create({ company: s1.id, full_name: 'Ali', gross_salary: 30000 })).id, true);
esit('müşteri2 o personeli görmez', await say(m2, 'Employee'), 0);
await reddedilir('müşteri kaydı başka şirkete taşıyamaz', () => m1.TaxDocument.update(td1.id, { company: s2.id }));
esit('kayıt yerinde kaldı', (await admin.TaxDocument.filter({ id: td1.id }, 'id', 1))[0].company, s1.id);

// Şirketi henüz atanmamış yükleme: yalnızca yükleyen ve ekip görür
const atanmamis = await m1.TaxDocument.create({ doc_type: 'kdv', status: 'pending', file_name: 'x.pdf' });
esit('atanmamış yükleme yükleyene görünür', await say(m1, 'TaxDocument', { id: atanmamis.id }), 1);
esit('atanmamış yükleme diğer müşteriye görünmez', await say(m2, 'TaxDocument', { id: atanmamis.id }), 0);
esit('atanmamış yükleme ekibe görünür', await say(muhasebe, 'TaxDocument', { id: atanmamis.id }), 1);
esit('müşteri yüklemesini kendi şirketine atar', (await m1.TaxDocument.update(atanmamis.id, { company: s1.id })).company, s1.id);

// Silme: Base44'teki gibi çoğu tabloda yalnızca admin; kira sözleşmesi ve bulgular muhasebeci/müşteri silebilir
await reddedilir('müşteri beyanname silemez', () => m1.TaxDocument.delete(td1.id));
const kira = await m1.RentContract.create({ company: s1.id, landlord_name: 'Ev Sahibi', monthly_rent_amount: 1000 });
esit('müşteri kendi kira sözleşmesini siler', (await m1.RentContract.deleteMany({ company: s1.id })).deleted, 1);
esit('kira silindi', await say(admin, 'RentContract', { id: kira.id }), 0);

// client_users ile paylaşım
await muhasebe.Company.update(ekipSirketi.id, { client_users: [id.musteri2] });
esit('client_users listesindeki müşteri ekip şirketini görür', (await m2.Company.list()).map((c) => c.name).sort(), ['AMWAL Müşterisi A.Ş.', 'Müşteri2 Ltd']);
esit('…ve o şirketin beyannamesini görür', await say(m2, 'TaxDocument'), 2);
await reddedilir('paylaşılan şirketi müşteri silemez', async () => { await m2.Company.delete(ekipSirketi.id); return (await admin.Company.filter({ id: ekipSirketi.id }, 'id', 1)).length ? null : 'silindi'; });

// --- ayarlar ve referans tabloları
await admin.Settings.create({ corporate_tax_rate: 25 });
await admin.TaxSetting.create({ key: 'kdv_genel', value: 20 });
esit('müşteri ayarları okur', (await m1.Settings.list()).length, 1);
esit('müşteri vergi ayarlarını okur', (await m1.TaxSetting.list()).length, 1);
await reddedilir('müşteri ayar ekleyemez', () => m1.Settings.create({ corporate_tax_rate: 0 }));
await reddedilir('müşteri vergi ayarı değiştiremez', () => m1.TaxSetting.create({ key: 'x', value: 1 }));
esit('muhasebeci ayarları günceller', !!(await muhasebe.Settings.create({ corporate_tax_rate: 25 })).id, true);
await reddedilir('muhasebeci vergi kuralı ekleyemez (yalnızca admin)', () => muhasebe.RuleDefinition.create({ code: 'x' }));

// --- abonelik
await servis.Subscription.create({ user_id: id.musteri1, plan: 'starter', status: 'trialing' });
esit('müşteri kendi aboneliğini görür', await say(m1, 'Subscription'), 1);
esit('müşteri başkasının aboneliğini görmez', await say(m2, 'Subscription'), 0);
await reddedilir('müşteri kendine abonelik yazamaz', () => m2.Subscription.create({ user_id: id.musteri2, plan: 'pro', status: 'active' }));

// --- kullanıcılar
const gorunen = (await m1.User.filter({}, 'email', 20)).map((u) => u.email);
esit('müşteri diğer müşterileri görmez, ekibi görür', gorunen, ['admin@vergi.test', 'muhasebe@vergi.test', 'musteri1@vergi.test']);
const ben = (await m1.User.filter({ email: 'musteri1@vergi.test' }, 'email', 1))[0];
await reddedilir('müşteri rolünü yükseltemez', () => m1.User.update(ben.id, { role: 'accountant' }));
esit('müşteri dilini değiştirir', (await m1.User.update(ben.id, { language: 'tr' })).language, 'tr');

// --- dondurulmuş hesap
await servis.User.update(ben.id, { disabled: true });
esit('dondurulmuş müşteri şirket göremez', await say(m1, 'Company'), 0);
await reddedilir('dondurulmuş müşteri şirket ekleyemez', () => m1.Company.create({ name: 'y' }));
await servis.User.update(ben.id, { disabled: false });
esit('açılınca erişim geri gelir', await say(m1, 'Company'), 1);

// --- dosyalar: ekip müşteri şirketine dosya yüklerse müşteri açabilir, başka müşteri açamaz
await muhasebe.TaxDocument.create({ company: s1.id, doc_type: 'kdv', file_uri: 'ozel/2026/12/ekip.pdf' });
const { default: pg } = await import('pg');
const db = new pg.Pool({ host: process.env.PGHOST || '/tmp', port: Number(process.env.PGPORT || 5433), user: 'postgres', database: process.env.PGDATABASE || 'vergitakip' });
await db.query("insert into storage.objects (bucket_id, name, owner) values ('ozel', '2026/12/ekip.pdf', '22222222-2222-2222-2222-222222222222'), ('ozel', '2026/12/sahipsiz.pdf', '22222222-2222-2222-2222-222222222222')");
const gor = async (sub) => {
  const c = await db.connect();
  try {
    await c.query('begin'); await c.query('set local role authenticated');
    await c.query("select set_config('request.jwt.claim.sub', $1, true)", [sub]);
    return (await c.query("select name from storage.objects where bucket_id = 'ozel' order by name")).rows.map((r) => r.name);
  } finally { await c.query('rollback'); c.release(); }
};
esit('dosya: müşteri kendi şirketinin dosyasını açar', await gor('33333333-3333-3333-3333-333333333333'), ['2026/12/ekip.pdf']);
esit('dosya: diğer müşteri açamaz', await gor('44444444-4444-4444-4444-444444444444'), []);
esit('dosya: ekip hepsini görür', (await gor('22222222-2222-2222-2222-222222222222')).length, 2);
await db.end();

// --- veri katmanı (yeni SDK API'si)
const sayfa = await muhasebe.TaxDocument.filter({ period_year: 2026 }, { sort: 'doc_type', limit: 2 });
esit('filter sayfa: items + has_more', [sayfa.items.length, sayfa.has_more], [2, true]);
const ag = await muhasebe.TaxDocument.aggregate({ groupBy: 'doc_type' });
esit('aggregate groupBy', ag.rows.map((r) => [r.doc_type, r.count]).sort(), [['kdv', 4], ['muhtasar', 1]]);

console.log(hata ? `\n${hata} HATA` : '\nTüm testler geçti', `(${sorgular.length} SQL sorgusu)`);
await kapat();
process.exit(hata ? 1 : 0);
