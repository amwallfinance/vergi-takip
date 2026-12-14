// Toplu Sorgulama işleyicisi — yalnızca sistem çağırır (pg_cron her dakika / iş başlatılınca x-cron-secret ile).
//
// Akış (E-Mükellef'teki tarayıcı döngüsünün sunucudaki karşılığı):
//   1) sorgu_gorev_al()  → sıradaki görevleri (şirket × gün) kilitleyerek alır
//   2) şirket başına bir kez yetki kontrolü (checkauth); yetki yoksa o şirketin kalan günleri atlanır
//   3) o günün faturaları → sorgu_fatura'ya upsert (aynı fatura ikinci kez eklenmez)
//   4) sorgu_gorev_bitir() → görev sonucu; iş sayaçlarını tetikleyici günceller (Realtime ile ekrana gider)
// Bir çağrı en fazla ~SURE_MS çalışır; kalan görevleri bir sonraki dakika devralır.
import { servis, zamanlanmisCagriMi } from '../_shared/base44.ts';
import { baglantiSec, GeciciHata, type Fatura, type SorguTuru, type YetkiSonucu } from './baglantilar.ts';

const SURE_MS = 50_000;
const PARTI = 10;
const ESZAMANLI = 2; // GİB'e aynı anda en fazla 2 istek (hesabın engellenmemesi için)
const BEKLEME_MS = 300; // istekler arası kısa ara

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Gorev = { id: number; is_id: string; tur: SorguTuru; company: string; vkn: string | null; sirket_adi: string | null; gun: string };

export default async function (req: Request) {
  if (!(await zamanlanmisCagriMi(req))) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const sb = servis();
  const baglanti = baglantiSec(Deno.env.get('GIB_BAGLANTI'));
  const yetkiOnbellek = new Map<string, Promise<YetkiSonucu>>();
  const baslangic = Date.now();
  const ozet = { gorev: 0, fatura: 0, hata: 0 };

  async function bitir(id: number, durum: string, faturaSayisi = 0, hata: string | null = null) {
    const { error } = await sb.rpc('sorgu_gorev_bitir', { p_id: id, p_durum: durum, p_fatura_sayisi: faturaSayisi, p_hata: hata });
    if (error) console.error('sorgu_gorev_bitir', id, error.message);
  }

  async function isle(g: Gorev) {
    const sirket = { id: g.company, vkn: g.vkn, ad: g.sirket_adi };
    try {
      const anahtar = `${g.company}|${g.tur}`;
      if (!yetkiOnbellek.has(anahtar)) yetkiOnbellek.set(anahtar, baglanti.yetkiKontrol(sirket, g.tur));
      const yetki = await yetkiOnbellek.get(anahtar)!;
      if (!yetki.ok) {
        ozet.hata++;
        return bitir(g.id, 'yetki_yok', 0, yetki.mesaj);
      }

      const liste: Fatura[] = await baglanti.faturalar(sirket, g.gun, g.tur);
      const [belge_turu, yon] = g.tur.split('_');
      if (liste.length) {
        const satirlar = liste.map((f) => ({
          ...f,
          company: g.company,
          belge_turu,
          yon,
          kaynak: baglanti.kaynak,
          son_is_id: g.is_id,
          updated_date: new Date().toISOString(),
        }));
        const { error } = await sb.from('sorgu_fatura')
          .upsert(satirlar, { onConflict: 'company,belge_turu,yon,karsi_vkn,belge_no' });
        if (error) throw new GeciciHata(`Kayıt hatası: ${error.message}`);
      }
      ozet.gorev++;
      ozet.fatura += liste.length;
      await bitir(g.id, 'tamam', liste.length);
    } catch (e) {
      ozet.hata++;
      const mesaj = (e as Error)?.message || 'Bilinmeyen hata';
      // Geçici hata → yeniden denenecek (3 denemeden sonra veritabanı "hata" yapar)
      await bitir(g.id, e instanceof GeciciHata ? 'bekliyor' : 'hata', 0, mesaj);
    }
  }

  while (Date.now() - baslangic < SURE_MS) {
    const { data, error } = await sb.rpc('sorgu_gorev_al', { p_adet: PARTI });
    if (error) throw new Error(`sorgu_gorev_al: ${error.message}`);
    const gorevler = (data || []) as Gorev[];
    if (!gorevler.length) break;

    // Aynı şirketin günleri aynı kuyrukta sırayla; en fazla ESZAMANLI şirket paralel
    const kuyruklar = new Map<string, Gorev[]>();
    for (const g of gorevler) (kuyruklar.get(g.company) ?? kuyruklar.set(g.company, []).get(g.company)!).push(g);
    const sira = [...kuyruklar.values()];
    await Promise.all(Array.from({ length: Math.min(ESZAMANLI, sira.length) }, async () => {
      for (let k = sira.shift(); k; k = sira.shift()) {
        for (const g of k) {
          await isle(g);
          await bekle(BEKLEME_MS);
        }
      }
    }));
  }

  return Response.json({ ok: true, kaynak: baglanti.kaynak, ...ozet, sure_ms: Date.now() - baslangic });
}
