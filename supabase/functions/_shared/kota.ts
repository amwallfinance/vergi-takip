// Yapay zekâ kotası: herkese açık kayıtta müşteri başına günlük çağrı sınırı (maliyet kötüye kullanımına karşı).
// AMWAL ekibi (admin, accountant) sınırsız. Sınır Edge Function gizli değeri AI_GUNLUK_SINIR ile değişir (varsayılan 30).
export async function yapayZekaKotasi(base44: any, user: any): Promise<Response | null> {
  const sinir = Number(Deno.env.get('AI_GUNLUK_SINIR') || 30);
  const { data, error } = await base44.asServiceRole.supabase.rpc('ai_kota_kullan', { p_kullanici: user.id, p_sinir: sinir });
  if (error) return Response.json({ error: 'Quota check failed' }, { status: 500 });
  if (data === false) {
    return Response.json(
      { error: `Daily AI limit reached (${sinir}). Try again tomorrow. / تم بلوغ الحد اليومي. / Günlük sınıra ulaşıldı.` },
      { status: 429 }
    );
  }
  return null;
}
