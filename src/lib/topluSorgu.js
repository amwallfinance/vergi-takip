// Data access for the bulk query screen (tables sorgu_isi / sorgu_gorevi / sorgu_fatura, migration 09).
// All writes go through the RPCs toplu_sorgu_baslat / toplu_sorgu_iptal; the server does the querying.
import { supabase } from "@/api/base44Client";

export const SORGU_TURLERI = ["earsiv_gelen", "earsiv_giden", "efatura_gelen", "efatura_giden"];
export const EN_FAZLA_GUN = 31;

const hata = (error) => {
  if (error) throw new Error(error.message);
};

/** Istanbul calendar date (YYYY-MM-DD) */
export function bugun() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

export function gunSayisi(baslangic, bitis) {
  if (!baslangic || !bitis) return 0;
  const fark = (Date.parse(bitis) - Date.parse(baslangic)) / 86400000;
  return Number.isFinite(fark) && fark >= 0 ? Math.round(fark) + 1 : 0;
}

export function aralikGecerli(baslangic, bitis) {
  const n = gunSayisi(baslangic, bitis);
  return n >= 1 && n <= EN_FAZLA_GUN && bitis <= bugun();
}

export async function sorguBaslat({ tur, sirketler, baslangic, bitis }) {
  const { data, error } = await supabase.rpc("toplu_sorgu_baslat", {
    p_tur: tur,
    p_sirketler: sirketler,
    p_baslangic: baslangic,
    p_bitis: bitis,
  });
  hata(error);
  return data;
}

export async function sorguIptal(isId) {
  const { error } = await supabase.rpc("toplu_sorgu_iptal", { p_is_id: isId });
  hata(error);
}

export async function isleriGetir(limit = 30) {
  const { data, error } = await supabase
    .from("sorgu_isi")
    .select("*")
    .order("created_date", { ascending: false })
    .limit(limit);
  hata(error);
  return data || [];
}

/** Per-company summary of one job */
export async function isDetayi(isId) {
  const { data, error } = await supabase
    .from("sorgu_gorevi")
    .select("company, gun, durum, fatura_sayisi, hata")
    .eq("is_id", isId)
    .order("gun")
    .limit(10000);
  hata(error);
  const ozet = new Map();
  for (const g of data || []) {
    const s = ozet.get(g.company) || { company: g.company, gunler: 0, durumlar: {}, fatura: 0, hata: null };
    s.gunler += 1;
    s.durumlar[g.durum] = (s.durumlar[g.durum] || 0) + 1;
    s.fatura += g.fatura_sayisi || 0;
    if (g.hata && !s.hata && g.durum !== "atlandi") s.hata = g.hata;
    ozet.set(g.company, s);
  }
  return [...ozet.values()];
}

export const FATURA_SINIRI = 500;

export async function faturalariGetir({ company, tur, baslangic, bitis }) {
  let q = supabase
    .from("sorgu_fatura")
    .select("id, company, yon, belge_turu, karsi_vkn, karsi_unvan, belge_no, tarih, matrah, kdv, toplam, para_birimi, durum, kaynak")
    .order("tarih", { ascending: false })
    .order("belge_no")
    .limit(FATURA_SINIRI + 1);
  if (company && company !== "all") q = q.eq("company", company);
  if (tur && tur !== "all") {
    const [belgeTuru, yon] = tur.split("_");
    q = q.eq("belge_turu", belgeTuru).eq("yon", yon);
  }
  if (baslangic) q = q.gte("tarih", baslangic);
  if (bitis) q = q.lte("tarih", bitis);
  const { data, error } = await q;
  hata(error);
  const liste = data || [];
  return { items: liste.slice(0, FATURA_SINIRI), fazla: liste.length > FATURA_SINIRI };
}

/** Live job progress. Returns an unsubscribe function. */
export function isleriDinle(onChange) {
  const kanal = supabase
    .channel(`sorgu-isi-${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "sorgu_isi" }, (p) => onChange(p))
    .subscribe();
  return () => {
    supabase.removeChannel(kanal);
  };
}
