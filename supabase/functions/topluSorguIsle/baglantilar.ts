// Toplu sorgulama bağdaştırıcıları (adapter).
// İşleyici (entry.ts) hangi kaynaktan sorgulandığını bilmez; her kaynak bu arayüzü uygular:
//   yetkiKontrol(sirket)          → bu şirket için GİB'e erişim var mı? (E-Mükellef'teki "checkauth")
//   faturalar(sirket, gun, tur)   → o günün faturaları, ayrıntılarıyla ("documents" + "document_id")
//
// Şimdilik yalnızca "deneme" bağdaştırıcısı var: GİB'e hiç bağlanmaz, VKN + gün + türden türetilen sabit
// (her çalıştırmada aynı) sahte faturalar üretir. Ekran, ilerleme, tekrar deneme ve kayıt akışını
// gerçek bağlantı gelmeden uçtan uca denemek içindir. Bu faturalar kaynak = 'deneme' ile işaretlenir.

export type SorguTuru = 'earsiv_gelen' | 'earsiv_giden' | 'efatura_gelen' | 'efatura_giden';

export interface Sirket {
  id: string;
  vkn: string | null;
  ad: string | null;
}

export interface Fatura {
  karsi_vkn: string;
  karsi_unvan: string | null;
  belge_no: string;
  ettn: string | null;
  tarih: string; // YYYY-MM-DD
  matrah: number | null;
  kdv: number | null;
  toplam: number | null;
  para_birimi: string;
  durum: string | null;
  detay: Record<string, unknown> | null;
}

export type YetkiSonucu = { ok: true } | { ok: false; mesaj: string };

/** Geçici hata (ağ, zaman aşımı, GİB yoğunluğu): görev yeniden denenir. */
export class GeciciHata extends Error {}

export interface Baglanti {
  kaynak: 'gib' | 'deneme';
  yetkiKontrol(sirket: Sirket, tur: SorguTuru): Promise<YetkiSonucu>;
  faturalar(sirket: Sirket, gun: string, tur: SorguTuru): Promise<Fatura[]>;
}

// ---------------------------------------------------------------- deneme bağdaştırıcısı
function ozet(metin: string): number {
  // FNV-1a: aynı girdi → aynı sayı
  let h = 0x811c9dc5;
  for (let i = 0; i < metin.length; i++) {
    h ^= metin.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const DENEME_FIRMALAR = [
  ['1234567890', 'Örnek Kırtasiye Ltd. Şti.'],
  ['2345678901', 'Deneme Lojistik A.Ş.'],
  ['3456789012', 'Test Yazılım Hizmetleri Ltd. Şti.'],
  ['4567890123', 'Numune Gıda San. Tic. A.Ş.'],
  ['5678901234', 'Prova Enerji Ltd. Şti.'],
] as const;

export const vknGecerli = (vkn: string | null | undefined) => !!vkn && /^\d{10,11}$/.test(vkn.trim());

export const denemeBaglantisi: Baglanti = {
  kaynak: 'deneme',
  async yetkiKontrol(sirket) {
    if (!vknGecerli(sirket.vkn)) return { ok: false, mesaj: 'VKN/TCKN eksik veya hatalı' };
    // Gerçek hayattaki "Aracılık sözleşmesi yok" durumunu taklit eder: VKN'si 0 ile biten şirketler
    if (sirket.vkn!.trim().endsWith('0')) return { ok: false, mesaj: 'Aracılık ve Sorumluluk Sözleşmesi bulunamadı (deneme)' };
    return { ok: true };
  },
  async faturalar(sirket, gun, tur) {
    const tohum = ozet(`${sirket.vkn}|${gun}|${tur}`);
    const adet = tohum % 4; // 0–3 fatura
    const onEk = tur.startsWith('earsiv') ? 'EAR' : 'EFT';
    const yil = gun.slice(0, 4);
    const liste: Fatura[] = [];
    for (let i = 0; i < adet; i++) {
      const h = ozet(`${tohum}|${i}`);
      const [karsiVkn, karsiUnvan] = DENEME_FIRMALAR[h % DENEME_FIRMALAR.length];
      const matrah = Math.round(((h % 4_000_000) / 100 + 50) * 100) / 100;
      const oran = [0.01, 0.1, 0.2][h % 3];
      const kdv = Math.round(matrah * oran * 100) / 100;
      liste.push({
        karsi_vkn: karsiVkn,
        karsi_unvan: karsiUnvan,
        belge_no: `${onEk}${yil}${String(h % 1_000_000_000).padStart(9, '0')}`,
        ettn: null,
        tarih: gun,
        matrah,
        kdv,
        toplam: Math.round((matrah + kdv) * 100) / 100,
        para_birimi: 'TRY',
        durum: 'Onaylandı',
        detay: { deneme: true, kdv_orani: oran * 100 },
      });
    }
    return liste;
  },
};

// ---------------------------------------------------------------- gerçek GİB bağdaştırıcısı (henüz yok)
export const gibBaglantisi: Baglanti = {
  kaynak: 'gib',
  async yetkiKontrol() {
    return { ok: false, mesaj: 'GİB bağlantısı henüz kurulmadı' };
  },
  async faturalar() {
    throw new Error('GİB bağlantısı henüz kurulmadı');
  },
};

export function baglantiSec(mod: string | undefined): Baglanti {
  return mod === 'gib' ? gibBaglantisi : denemeBaglantisi;
}
