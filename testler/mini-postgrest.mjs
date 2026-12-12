// Test amaçlı küçük PostgREST taklidi: supabase-js'nin ürettiği HTTP isteklerini SQL'e çevirir
// ve yerel Postgres'te RLS ile (role authenticated + jwt sub) çalıştırır.
const pg = (await import(typeof Deno !== 'undefined' ? 'npm:pg@8' : 'pg')).default;
pg.types.setTypeParser(1700, parseFloat);

const pool = new pg.Pool({ host: process.env.PGHOST || '/tmp', port: Number(process.env.PGPORT || 5433), user: 'postgres', database: process.env.PGDATABASE || 'vergitakip' });
export const sorgular = [];

const qi = (s) => '"' + s.replace(/"/g, '""') + '"';
function kolon(ifade) {
  // _extra->>alan
  const m = ifade.match(/^([a-z_0-9]+)->>(.+)$/i);
  if (m) return `${qi(m[1])}->>'${m[2].replace(/'/g, "''")}'`;
  return qi(ifade);
}

function bol(s, ayrac = ',') {
  const out = []; let d = 0, q = false, cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' && s[i - 1] !== '\\') q = !q;
    if (!q && c === '(') d++;
    if (!q && c === ')') d--;
    if (!q && d === 0 && c === ayrac) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  if (cur) out.push(cur);
  return out;
}
const tirnaksiz = (v) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\') : v);

function kosul(col, opDeger, params) {
  let neg = false;
  if (opDeger.startsWith('not.')) { neg = true; opDeger = opDeger.slice(4); }
  const i = opDeger.indexOf('.');
  const op = opDeger.slice(0, i); const v = opDeger.slice(i + 1);
  const c = kolon(col);
  const p = (x) => { params.push(x); return `$${params.length}`; };
  let sql;
  switch (op) {
    case 'eq': sql = `${c}::text = ${p(tirnaksiz(v))}`; break;
    case 'neq': sql = `${c}::text <> ${p(tirnaksiz(v))}`; break;
    case 'gt': case 'gte': case 'lt': case 'lte': {
      const o = { gt: '>', gte: '>=', lt: '<', lte: '<=' }[op];
      const val = tirnaksiz(v);
      sql = /^-?\d+(\.\d+)?$/.test(val) ? `${c} ${o} ${p(Number(val))}` : `${c}::text ${o} ${p(val)}`; break;
    }
    case 'in': sql = `${c}::text = any(${p(bol(v.slice(1, -1)).map(tirnaksiz))})`; break;
    case 'is': sql = v === 'null' ? `${c} is null` : `${c} is ${v}`; break;
    case 'cs': sql = `${c} @> ${p(v)}::jsonb`; break;
    case 'imatch': sql = `${c}::text ~* ${p(tirnaksiz(v))}`; break;
    default: throw new Error('op yok: ' + op);
  }
  return neg ? `not (${sql})` : sql;
}

function mantik(ifade, birlestir, params) {
  // ifade: "(a.eq.1,and(b.eq.2,c.gt.3))"
  const ic = ifade.slice(1, -1);
  return '(' + bol(ic).map((parca) => {
    const m = parca.match(/^(and|or)(\(.*\))$/);
    if (m) return mantik(m[2], m[1], params);
    const j = parca.indexOf('.');
    return kosul(parca.slice(0, j), parca.slice(j + 1), params);
  }).join(` ${birlestir} `) + ')';
}

export async function fakeFetch(url, opts = {}) {
  const u = new URL(url);
  const yol = u.pathname.replace(/^\/rest\/v1\//, '');
  const yontem = (opts.method || 'GET').toUpperCase();
  const h = new Headers(opts.headers);
  const token = (h.get('Authorization') || '').replace('Bearer ', '');
  const tablo = `public.${qi(yol)}`;
  const params = [];
  const where = []; let order = []; let limit = null; let offset = null;
  for (const [k, v] of u.searchParams) {
    if (k === 'select' || k === 'columns' || k === 'on_conflict') continue;
    if (k === 'order') { order = v.split(',').map((o) => { const [c, dir, nulls] = o.split('.'); return `${kolon(c)} ${dir === 'desc' ? 'desc' : 'asc'}${nulls === 'nullslast' ? ' nulls last' : nulls === 'nullsfirst' ? ' nulls first' : ''}`; }); continue; }
    if (k === 'limit') { limit = Number(v); continue; }
    if (k === 'offset') { offset = Number(v); continue; }
    if (k === 'or') { where.push(mantik(v, 'or', params)); continue; }
    if (k === 'and') { where.push(mantik(v, 'and', params)); continue; }
    where.push(kosul(k, v, params));
  }
  const w = where.length ? ' where ' + where.join(' and ') : '';
  let sql;
  if (yontem === 'GET') {
    const sec = u.searchParams.get('select');
    const kolonlar = sec && sec !== '*' ? sec.split(',').map((c) => kolon(c.trim())).join(', ') : '*';
    sql = `select ${kolonlar} from ${tablo}${w}${order.length ? ' order by ' + order.join(', ') : ''}${limit != null ? ' limit ' + limit : ''}${offset != null ? ' offset ' + offset : ''}`;
  } else if (yontem === 'POST') {
    const govde = JSON.parse(opts.body); const satirlar = Array.isArray(govde) ? govde : [govde];
    params.push(JSON.stringify(satirlar));
    sql = `insert into ${tablo} select * from jsonb_populate_recordset(null::${tablo}, $${params.length}::jsonb) returning *`;
    // varsayılanlar için: yalnızca verilen kolonları ekle
    const kolonlar = [...new Set(satirlar.flatMap(Object.keys))];
    sql = `insert into ${tablo} (${kolonlar.map(qi).join(',')}) select ${kolonlar.map(qi).join(',')} from jsonb_populate_recordset(null::${tablo}, $${params.length}::jsonb)`;
    const oc = u.searchParams.get('on_conflict');
    if (oc && /merge-duplicates/.test(h.get('Prefer') || '')) sql += ` on conflict (${qi(oc)}) do update set ${kolonlar.filter((k) => k !== oc).map((k) => `${qi(k)} = excluded.${qi(k)}`).join(', ')}`;
    sql += ' returning *';
  } else if (yontem === 'PATCH') {
    const govde = JSON.parse(opts.body);
    params.push(JSON.stringify(govde));
    const n = params.length;
    const set = Object.keys(govde).map((k) => `${qi(k)} = (jsonb_populate_record(null::${tablo}, $${n}::jsonb)).${qi(k)}`).join(', ');
    sql = `update ${tablo} set ${set}${w} returning *`;
  } else if (yontem === 'DELETE') {
    sql = `delete from ${tablo}${w} returning *`;
  } else if (yontem === 'HEAD') {
    sql = `select * from ${tablo}${w}`;
  }
  sorgular.push(sql);
  const istemci = await pool.connect();
  try {
    await istemci.query('begin');
    if (token !== 'servis') {
      await istemci.query('set local role authenticated');
      await istemci.query(`select set_config('request.jwt.claim.sub', $1, true)`, [token === 'anon' ? '' : token]);
    }
    const r = await istemci.query(sql, params);
    await istemci.query('commit');
    const tek = (h.get('Accept') || '').includes('vnd.pgrst.object');
    if (tek) {
      if (r.rows.length !== 1) return new Response(JSON.stringify({ code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' }), { status: 406, headers: { 'content-type': 'application/json' } });
      return new Response(JSON.stringify(r.rows[0]), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (yontem === 'HEAD') return new Response(null, { status: 200, headers: { 'content-range': `0-${r.rows.length - 1}/${r.rows.length}` } });
    return new Response(JSON.stringify(r.rows), { status: 200, headers: { 'content-type': 'application/json' } });
  } catch (e) {
    await istemci.query('rollback');
    return new Response(JSON.stringify({ code: e.code, message: e.message, details: e.detail }), { status: e.code === '42501' ? 403 : 400, headers: { 'content-type': 'application/json' } });
  } finally {
    istemci.release();
  }
}

export const kapat = () => pool.end();
