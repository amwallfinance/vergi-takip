// Base44 sunucu SDK'sının (createClientFromRequest) Supabase üzerindeki karşılığı.
//
// Fonksiyonlar eskisi gibi yazılmaya devam eder:
//   const base44 = createClientFromRequest(req);
//   const user = await base44.auth.me();
//   await base44.asServiceRole.entities.Fatura.filter({ ... });
//
// - base44.entities.*               → kullanıcının yetkileriyle (RLS uygulanır)
// - base44.asServiceRole.entities.* → servis rolüyle (RLS atlanır) — yalnızca yetki kontrolünden sonra
// - Zamanlanmış görevler `x-cron-secret` başlığıyla çağrılır; auth.me() bu durumda "Otomatik Sistem" (admin) döner.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { varlikFabrikasi } from './varlikCekirdek.js';
import meta from './varliklar.json' with { type: 'json' };
import { core } from './entegrasyonlar.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVIS = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

let servisIstemci: SupabaseClient | null = null;
export function servis(): SupabaseClient {
  if (!servisIstemci) {
    servisIstemci = createClient(URL_, SERVIS, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return servisIstemci;
}

const servisVarliklar: Record<string, any> = varlikFabrikasi(servis, meta);

export const SISTEM_KULLANICISI = Object.freeze({
  id: 'sistem',
  email: 'sistem@vergi-takip',
  full_name: 'Otomatik Sistem',
  role: 'admin',
  aktif: true,
});

function sabitZamanliEsit(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) fark |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return fark === 0;
}

/** Zamanlanmış görev çağrısı mı? Anahtar Vault'taki cron_secret ile (veya CRON_SECRET ortam değişkeniyle) karşılaştırılır. */
export async function zamanlanmisCagriMi(req: Request): Promise<boolean> {
  const gelen = req.headers.get('x-cron-secret') || '';
  if (!gelen) return false;
  const ortam = Deno.env.get('CRON_SECRET') || '';
  if (ortam && sabitZamanliEsit(ortam, gelen)) return true;
  const { data, error } = await servis().rpc('cron_gizli_dogrula', { gelen });
  return !error && data === true;
}

export function createClientFromRequest(req: Request) {
  const yetki = req.headers.get('Authorization') || '';
  const jwt = yetki.startsWith('Bearer ') ? yetki.slice(7) : '';
  const servisAnahtari = !!jwt && sabitZamanliEsit(jwt, SERVIS);
  // Zamanlanmış çağrı doğrulanana kadar sistem yetkisi verilmez (auth.me() doğrular)
  let sistem = servisAnahtari;
  const sistemDogrula = async () => (sistem = servisAnahtari || (await zamanlanmisCagriMi(req)));

  let kullaniciIstemci: SupabaseClient | null = null;
  const kullanici = (): SupabaseClient => {
    if (sistem) return servis();
    if (!kullaniciIstemci) {
      kullaniciIstemci = createClient(URL_, ANON, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${jwt || ANON}` } },
      });
    }
    return kullaniciIstemci;
  };

  let benOnbellek: Promise<any> | null = null;
  async function me() {
    if (await sistemDogrula()) return { ...SISTEM_KULLANICISI };
    if (!jwt || jwt === ANON) throw Object.assign(new Error('Oturum açılmamış'), { status: 401 });
    const { data, error } = await servis().auth.getUser(jwt);
    if (error || !data.user) throw Object.assign(new Error('Oturum geçersiz'), { status: 401 });
    const { data: satir } = await servis().from('app_user').select('*').eq('auth_id', data.user.id).maybeSingle();
    if (!satir) throw Object.assign(new Error('Bu hesap sisteme kayıtlı değil'), { status: 403 });
    if (satir.disabled || satir.aktif === false) throw Object.assign(new Error('Hesabınız aktif değil'), { status: 403 });
    const { _extra, auth_id, ...gerisi } = satir;
    return { ...(_extra || {}), ...gerisi };
  }

  const entegrasyonlar = { Core: core };

  return {
    entities: varlikFabrikasi(kullanici, meta) as Record<string, any>,
    auth: {
      me: () => (benOnbellek ??= me()),
      isAuthenticated: async () => { try { await me(); return true; } catch { return false; } },
    },
    integrations: entegrasyonlar,
    users: {
      // Davetler davetSistemi fonksiyonu ile yönetilir; platform daveti gerekmez.
      inviteUser: async () => ({ ok: true }),
    },
    asServiceRole: {
      entities: servisVarliklar,
      integrations: entegrasyonlar,
      supabase: servis(),
    },
    supabase: kullanici(),
  };
}

