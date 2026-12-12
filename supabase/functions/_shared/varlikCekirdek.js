/**
 * Varlık (entity) çekirdeği — Base44 `entities.X.*` API'sinin Supabase üzerindeki karşılığı.
 *
 * Hem tarayıcıda (src/api/base44Client.js) hem de Edge Functions içinde
 * (supabase/functions/_shared/base44.ts) aynı kod kullanılır.
 * Kaynak: src/api/varlikCekirdek.js — `npm run esitle` ile supabase/functions/_shared/ altına kopyalanır.
 *
 * Desteklenen: list, filter, get, create, update, delete, bulkCreate, bulkUpdate, deleteMany, schema
 * Filtre operatörleri: eşitlik, $in, $nin, $ne, $gt, $gte, $lt, $lte, $regex, $exists, $or, $and
 */

const SAYFA = 1000; // PostgREST tek istekte en fazla bu kadar satır döndürür
const SISTEM = new Set(['id', 'created_date', 'updated_date', 'created_by', 'created_by_id']);

export class VarlikHatasi extends Error {
  constructor(mesaj, durum, ayrinti) {
    super(mesaj);
    this.status = durum;
    this.response = { status: durum, data: { error: mesaj, ...(ayrinti || {}) } };
    this.data = { error: mesaj };
  }
}

function hata(error, varsayilanDurum = 400) {
  if (!error) return null;
  const kod = error.code;
  let durum = varsayilanDurum;
  if (kod === '42501' || /row-level security/i.test(error.message || '')) durum = 403;
  if (kod === 'PGRST116') durum = 404;
  const mesaj = durum === 403 ? 'Bu işlem için yetkiniz yok' : (error.message || 'Veritabanı hatası');
  return new VarlikHatasi(mesaj, durum, { code: kod, details: error.details });
}

/** Değeri kolon tipine çevirir (formlardan gelen '' → null vb.) */
function donustur(deger, tip) {
  if (deger === undefined) return undefined;
  if (deger === null) return null;
  if (deger instanceof Date) deger = deger.toISOString();
  switch (tip) {
    case 'numeric': {
      if (deger === '' ) return null;
      if (typeof deger === 'number') return Number.isFinite(deger) ? deger : null;
      if (typeof deger === 'boolean') return deger ? 1 : 0;
      const n = Number(String(deger).replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    }
    case 'boolean':
      if (deger === '' ) return null;
      if (typeof deger === 'string') return deger === 'true' || deger === '1';
      return Boolean(deger);
    case 'jsonb':
      return deger;
    default:
      if (typeof deger === 'object') return JSON.stringify(deger);
      return String(deger);
  }
}

export function varlikFabrikasi(getClient, meta) {
  const onbellek = {};

  function kayitAc(satir) {
    if (!satir) return satir;
    const { _extra, auth_id, ...gerisi } = satir;
    return _extra && typeof _extra === 'object' ? { ..._extra, ...gerisi } : gerisi;
  }

  function hazirla(ad, veri, { guncelleme = false } = {}) {
    const m = meta[ad];
    const satir = {};
    const ekstra = {};
    let ekstraVar = false;
    for (const [k, v] of Object.entries(veri || {})) {
      if (v === undefined) continue;
      if (k === 'id' && guncelleme) continue;
      if (k === 'created_date' || k === 'updated_date') continue;
      if (k === '_extra' || k === 'auth_id') continue;
      if (SISTEM.has(k) || k in m.kolonlar) {
        satir[k] = donustur(v, m.kolonlar[k] || 'text');
      } else {
        ekstra[k] = v;
        ekstraVar = true;
      }
    }
    return { satir, ekstra: ekstraVar ? ekstra : null };
  }

  function kolonAdi(m, alan) {
    if (SISTEM.has(alan) || alan in m.kolonlar) return alan;
    return `_extra->>${alan}`;
  }

  function pgDeger(v) {
    if (v === null) return 'null';
    if (typeof v === 'string' && /[,()"\\]/.test(v)) return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    return String(v);
  }

  /** Tek bir koşulu PostgREST `or=(...)` sözdizimine çevirir (iç içe $or için) */
  function kosulMetni(m, sorgu) {
    const parcalar = [];
    for (const [alan, deger] of Object.entries(sorgu)) {
      if (alan === '$or') { parcalar.push(`or(${deger.map((q) => `and(${kosulMetni(m, q)})`).join(',')})`); continue; }
      if (alan === '$and') { parcalar.push(...deger.map((q) => kosulMetni(m, q))); continue; }
      const kolon = kolonAdi(m, alan);
      if (deger && typeof deger === 'object' && !Array.isArray(deger)) {
        for (const [op, v] of Object.entries(deger)) {
          const harita = { $gt: 'gt', $gte: 'gte', $lt: 'lt', $lte: 'lte', $ne: 'neq' };
          if (harita[op]) parcalar.push(v === null && op === '$ne' ? `${kolon}.not.is.null` : `${kolon}.${harita[op]}.${pgDeger(v)}`);
          else if (op === '$in') parcalar.push(`${kolon}.in.(${v.map(pgDeger).join(',')})`);
          else if (op === '$nin') parcalar.push(`${kolon}.not.in.(${v.map(pgDeger).join(',')})`);
          else if (op === '$exists') parcalar.push(v ? `${kolon}.not.is.null` : `${kolon}.is.null`);
          else if (op === '$regex') parcalar.push(`${kolon}.imatch.${pgDeger(v)}`);
          else if (op === '$options') continue;
          else throw new VarlikHatasi(`Desteklenmeyen filtre operatörü: ${op}`, 400);
        }
      } else if (deger === null) {
        parcalar.push(`${kolon}.is.null`);
      } else if (m.kolonlar[alan] === 'jsonb') {
        parcalar.push(`${kolon}.cs.${JSON.stringify(Array.isArray(deger) ? deger : [deger])}`);
      } else {
        parcalar.push(`${kolon}.eq.${pgDeger(deger)}`);
      }
    }
    return parcalar.join(',');
  }

  function filtreUygula(q, m, sorgu) {
    for (const [alan, deger] of Object.entries(sorgu || {})) {
      if (deger === undefined) continue;
      if (alan === '$or') { q = q.or(deger.map((s) => `and(${kosulMetni(m, s)})`).join(',')); continue; }
      if (alan === '$and') { for (const s of deger) q = filtreUygula(q, m, s); continue; }
      const kolon = kolonAdi(m, alan);
      const tip = m.kolonlar[alan];
      if (deger && typeof deger === 'object' && !Array.isArray(deger) && !(deger instanceof Date)) {
        for (const [op, v] of Object.entries(deger)) {
          const d = v instanceof Date ? v.toISOString() : v;
          switch (op) {
            case '$in': q = q.in(kolon, d); break;
            case '$nin': q = q.not(kolon, 'in', `(${d.map(pgDeger).join(',')})`); break;
            case '$ne': q = d === null ? q.not(kolon, 'is', null) : q.or(`${kolon}.neq.${pgDeger(d)},${kolon}.is.null`); break;
            case '$gt': q = q.gt(kolon, d); break;
            case '$gte': q = q.gte(kolon, d); break;
            case '$lt': q = q.lt(kolon, d); break;
            case '$lte': q = q.lte(kolon, d); break;
            case '$exists': q = d ? q.not(kolon, 'is', null) : q.is(kolon, null); break;
            case '$regex': q = q.filter(kolon, 'imatch', d); break;
            case '$options': break;
            default: throw new VarlikHatasi(`Desteklenmeyen filtre operatörü: ${op}`, 400);
          }
        }
      } else if (deger === null) {
        q = q.is(kolon, null);
      } else if (tip === 'jsonb') {
        // jsonb için JSON metni gönderilmeli (dizi verilirse postgrest-js Postgres dizi sözdizimi {a,b} üretir)
        q = q.contains(kolon, JSON.stringify(Array.isArray(deger) ? deger : [deger]));
      } else {
        q = q.eq(kolon, deger instanceof Date ? deger.toISOString() : tip === 'boolean' ? donustur(deger, 'boolean') : deger);
      }
    }
    return q;
  }

  function siralamaUygula(q, m, sort) {
    const alanlar = (sort ? String(sort) : '-created_date').split(',').map((s) => s.trim()).filter(Boolean);
    for (const s of alanlar) {
      const azalan = s.startsWith('-');
      const alan = azalan ? s.slice(1) : s.replace(/^\+/, '');
      q = q.order(kolonAdi(m, alan), { ascending: !azalan, nullsFirst: false });
    }
    // aynı değerlerde kararlı sıra
    return q.order('id', { ascending: true });
  }

  function api(ad) {
    if (onbellek[ad]) return onbellek[ad];
    const m = meta[ad];
    if (!m) return undefined;
    const tablo = () => getClient().from(m.tablo);

    function secim(alanlar) {
      if (!Array.isArray(alanlar) || !alanlar.length) return '*';
      // app_user tablosunda created_by / created_by_id kolonları yoktur
      const olusturanVar = m.tablo !== 'app_user';
      const sistem = ['id', 'created_date', 'updated_date', ...(olusturanVar ? ['created_by', 'created_by_id'] : [])];
      const kolonlar = new Set(sistem);
      let ekstra = false;
      for (const a of alanlar) {
        if (sistem.includes(a) || a in m.kolonlar) kolonlar.add(a);
        else if (!SISTEM.has(a)) ekstra = true;
      }
      if (ekstra) kolonlar.add('_extra');
      return [...kolonlar].join(',');
    }

    async function sorgula(sorgu, sort, limit, skip = 0, alanlar) {
      const ust = limit == null ? Infinity : Number(limit);
      const sonuc = [];
      let bas = Number(skip) || 0;
      while (sonuc.length < ust) {
        const adet = Math.min(SAYFA, ust - sonuc.length);
        let q = tablo().select(secim(alanlar));
        q = filtreUygula(q, m, sorgu);
        q = siralamaUygula(q, m, sort);
        const { data, error } = await q.range(bas, bas + adet - 1);
        if (error) throw hata(error);
        sonuc.push(...data.map(kayitAc));
        if (data.length < adet) break;
        bas += adet;
      }
      return sonuc;
    }

    async function olustur(veri) {
      const { satir, ekstra } = hazirla(ad, veri);
      if (ekstra) satir._extra = ekstra;
      const { data, error } = await tablo().insert(satir).select('*').single();
      if (error) throw hata(error);
      return kayitAc(data);
    }

    async function guncelle(id, veri) {
      const { satir, ekstra } = hazirla(ad, veri, { guncelleme: true });
      if (ekstra) {
        const { data: eski } = await tablo().select('_extra').eq('id', id).maybeSingle();
        satir._extra = { ...((eski && eski._extra) || {}), ...ekstra };
      }
      if (!Object.keys(satir).length) return api(ad).get(id);
      const { data, error } = await tablo().update(satir).eq('id', id).select('*');
      if (error) throw hata(error);
      if (!data.length) throw new VarlikHatasi(`${ad} kaydı bulunamadı veya güncelleme yetkiniz yok`, 404);
      return kayitAc(data[0]);
    }

    // Yeni SDK (0.8.x): filter(sorgu, { sort, limit, skip, cursor, fields }) → { items, next_cursor, has_more }
    // Eski SDK: filter(sorgu, sort, limit, skip, fields) → dizi. İkinci argüman nesne ise sayfa döner.
    async function sayfa(sorgu, secenek = {}) {
      const limit = secenek.limit == null ? 1000 : Math.max(1, Number(secenek.limit));
      let bas = Number(secenek.skip) || 0;
      if (secenek.cursor) {
        const n = Number(String(secenek.cursor).replace(/^o/, ''));
        if (Number.isFinite(n)) bas = n;
      }
      const satirlar = await sorgula(sorgu || {}, secenek.sort, limit + 1, bas, secenek.fields);
      const devam = satirlar.length > limit;
      const items = devam ? satirlar.slice(0, limit) : satirlar;
      return { items, has_more: devam, next_cursor: devam ? `o${bas + limit}` : null };
    }

    function sayfaMi(x) {
      return x !== null && typeof x === 'object' && !Array.isArray(x);
    }

    async function say(sorgu) {
      let q = tablo().select('id', { count: 'exact', head: true });
      q = filtreUygula(q, m, sorgu || {});
      const { count, error } = await q;
      if (error) throw hata(error);
      return count || 0;
    }

    // aggregate({ query, groupBy, sum: [...], dateBucket: { field, unit }, sort, limit }) → { rows }
    async function topla(secenek = {}) {
      const grup = secenek.groupBy || null;
      const kova = secenek.dateBucket || null;
      const toplamlar = Array.isArray(secenek.sum) ? secenek.sum : secenek.sum ? [secenek.sum] : [];
      const alanlar = [grup, kova && kova.field, ...toplamlar].filter(Boolean);
      const satirlar = await sorgula(secenek.query || {}, null, null, 0, alanlar.length ? alanlar : ['id']);
      const kesim = { day: 10, month: 7, year: 4 };
      const gruplar = new Map();
      for (const r of satirlar) {
        let anahtar = null;
        let etiket = null;
        let deger = null;
        if (kova) {
          const v = r[kova.field];
          deger = v ? String(v).slice(0, kesim[kova.unit] || 7) : null;
          etiket = kova.field;
          anahtar = deger;
        } else if (grup) {
          deger = r[grup] ?? null;
          etiket = grup;
          anahtar = deger === null ? '\u0000' : String(deger);
        } else {
          anahtar = '*';
        }
        let g = gruplar.get(anahtar);
        if (!g) {
          g = { count: 0 };
          if (etiket) g[etiket] = deger;
          for (const t of toplamlar) g[`sum_${t}`] = 0;
          gruplar.set(anahtar, g);
        }
        g.count += 1;
        for (const t of toplamlar) g[`sum_${t}`] += Number(r[t]) || 0;
      }
      let rows = [...gruplar.values()];
      if (!grup && !kova && !rows.length) {
        const bos = { count: 0 };
        for (const t of toplamlar) bos[`sum_${t}`] = 0;
        rows = [bos];
      }
      if (secenek.sort) {
        const azalan = String(secenek.sort).startsWith('-');
        const alan = String(secenek.sort).replace(/^[-+]/, '');
        rows.sort((a, b) => {
          const x = a[alan]; const y = b[alan];
          const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''));
          return azalan ? -c : c;
        });
      }
      if (secenek.limit) rows = rows.slice(0, Number(secenek.limit));
      return { rows };
    }

    const nesne = {
      list: (a, limit, skip, alanlar) => (sayfaMi(a) ? sayfa({}, a) : sorgula({}, a, limit, skip, alanlar)),
      filter: (sorgu, a, limit, skip, alanlar) =>
        (sayfaMi(a) ? sayfa(sorgu || {}, a) : sorgula(sorgu || {}, a, limit, skip, alanlar)),
      count: say,
      // upsert(kayitlar, { key: ['employee_id', 'date'] }) → { created, updated }
      async upsert(kayitlar, secenek = {}) {
        const liste = Array.isArray(kayitlar) ? kayitlar : [kayitlar];
        const anahtarlar = Array.isArray(secenek.key) ? secenek.key : [secenek.key || 'id'];
        const imza = (r) => anahtarlar.map((k) => String(r[k] ?? '')).join('\u0001');
        const mevcut = new Map();
        for (let i = 0; i < liste.length; i += 200) {
          const parca = liste.slice(i, i + 200);
          const sorgu = {};
          for (const k of anahtarlar) sorgu[k] = { $in: [...new Set(parca.map((r) => r[k]).filter((v) => v != null))] };
          const bulunan = await sorgula(sorgu, null, null, 0, [...anahtarlar, 'id']);
          for (const b of bulunan) mevcut.set(imza(b), b.id);
        }
        const yeni = [];
        let updated = 0;
        for (const r of liste) {
          const id = mevcut.get(imza(r));
          if (id) { await guncelle(id, r); updated += 1; } else yeni.push(r);
        }
        if (yeni.length) await nesne.bulkCreate(yeni);
        return { created: yeni.length, updated };
      },
      aggregate: topla,
      async updateMany(sorgu, degisiklik) {
        if (!sorgu || !Object.keys(sorgu).length) throw new VarlikHatasi('updateMany boş filtre ile çağrılamaz', 400);
        const veri = degisiklik && degisiklik.$set ? degisiklik.$set : degisiklik;
        const { satir, ekstra } = hazirla(ad, veri, { guncelleme: true });
        if (ekstra) throw new VarlikHatasi('updateMany yalnızca tanımlı alanları günceller', 400);
        let q = tablo().update(satir);
        q = filtreUygula(q, m, sorgu);
        const { data, error } = await q.select('id');
        if (error) throw hata(error);
        return { success: true, updated: data.length };
      },
      async get(id) {
        const { data, error } = await tablo().select('*').eq('id', id).maybeSingle();
        if (error) throw hata(error);
        if (!data) throw new VarlikHatasi(`${ad} kaydı bulunamadı: ${id}`, 404);
        return kayitAc(data);
      },
      create: olustur,
      update: guncelle,
      async delete(id) {
        const { data, error } = await tablo().delete().eq('id', id).select('id');
        if (error) throw hata(error);
        if (!data.length) throw new VarlikHatasi(`${ad} kaydı bulunamadı veya silme yetkiniz yok`, 404);
        return { success: true, id };
      },
      async bulkCreate(liste) {
        const sonuc = [];
        for (let i = 0; i < (liste || []).length; i += 500) {
          const satirlar = liste.slice(i, i + 500).map((v) => {
            const { satir, ekstra } = hazirla(ad, v);
            satir._extra = ekstra || {};
            return satir;
          });
          const { data, error } = await tablo().insert(satirlar).select('*');
          if (error) throw hata(error);
          sonuc.push(...data.map(kayitAc));
        }
        return sonuc;
      },
      async bulkUpdate(liste) {
        const sonuc = [];
        for (const { id, ...veri } of liste || []) sonuc.push(await guncelle(id, veri));
        return sonuc;
      },
      async deleteMany(sorgu) {
        if (!sorgu || !Object.keys(sorgu).length) throw new VarlikHatasi('deleteMany boş filtre ile çağrılamaz', 400);
        let q = tablo().delete();
        q = filtreUygula(q, m, sorgu);
        const { data, error } = await q.select('id');
        if (error) throw hata(error);
        return { success: true, deleted: data.length };
      },
      async schema() {
        const properties = {};
        for (const [k, t] of Object.entries(m.kolonlar)) {
          properties[k] = { type: t === 'numeric' ? 'number' : t === 'jsonb' ? 'array' : t === 'boolean' ? 'boolean' : 'string' };
        }
        return { name: ad, type: 'object', properties };
      },
      subscribe(cb) {
        const kanal = getClient()
          .channel(`varlik-${m.tablo}-${Math.random().toString(36).slice(2)}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: m.tablo }, (p) => {
            const tur = { INSERT: 'create', UPDATE: 'update', DELETE: 'delete' }[p.eventType];
            cb({ type: tur, id: (p.new && p.new.id) || (p.old && p.old.id), data: kayitAc(p.new) });
          })
          .subscribe();
        return () => getClient().removeChannel(kanal);
      },
    };
    onbellek[ad] = nesne;
    return nesne;
  }

  return new Proxy({}, {
    get(_, ad) {
      if (typeof ad !== 'string') return undefined;
      return api(ad);
    },
    has(_, ad) { return ad in meta; },
    ownKeys() { return Object.keys(meta); },
    getOwnPropertyDescriptor(_, ad) {
      return ad in meta ? { enumerable: true, configurable: true, value: api(ad) } : undefined;
    },
  });
}
