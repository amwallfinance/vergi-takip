// Her Edge Function'ı saran katman: CORS, hata → HTTP durum kodu, Deno.serve
type Isleyici = (req: Request) => Promise<Response> | Response;

const IZINLI = (Deno.env.get('IZINLI_KAYNAKLAR') || '*').split(',').map((s) => s.trim()).filter(Boolean);

function corsBasliklari(req: Request): Record<string, string> {
  const kaynak = req.headers.get('Origin') || '';
  const izin = IZINLI.includes('*') ? '*' : (IZINLI.includes(kaynak) ? kaynak : IZINLI[0]);
  return {
    'Access-Control-Allow-Origin': izin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Vary': 'Origin',
  };
}

export function sun(isleyici: Isleyici) {
  Deno.serve(async (req) => {
    const cors = corsBasliklari(req);
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
    let yanit: Response;
    try {
      yanit = await isleyici(req);
    } catch (e) {
      const durum = (e as any)?.status && Number((e as any).status) >= 400 ? Number((e as any).status) : 500;
      yanit = Response.json({ error: (e as Error)?.message || 'Sunucu hatası' }, { status: durum });
    }
    const basliklar = new Headers(yanit.headers);
    for (const [k, v] of Object.entries(cors)) basliklar.set(k, v);
    return new Response(yanit.body, { status: yanit.status, statusText: yanit.statusText, headers: basliklar });
  });
}
