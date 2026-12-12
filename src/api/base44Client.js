/**
 * Vergi Takip istemcisi — Base44 SDK yerine Supabase.
 *
 * Uygulamanın geri kalanı `base44.entities / auth / functions / integrations / users`
 * API'sini kullanmaya devam eder; bu dosya o çağrıları Supabase'e yönlendirir.
 */
import { createClient } from '@supabase/supabase-js';
import { varlikFabrikasi, VarlikHatasi } from './varlikCekirdek';
import meta from './varliklar.json';

function temizle(deger) {
  return String(deger || '').trim().replace(/^[A-Z_]+\s*=\s*/, '').replace(/^["']|["']$/g, '').trim();
}
function gecerliUrl(deger) {
  try { const u = new URL(deger); return /^https?:$/.test(u.protocol) ? deger.replace(/\/+$/, '') : null; } catch { return null; }
}

// Proje adresi ve yayınlanabilir anahtar herkese açıktır (yetkiyi RLS belirler).
// Ortam değişkeni yoksa/yanlışsa varsayılan proje kullanılır.
const VARSAYILAN_URL = 'https://ttvfqgaxdnooptluhyiu.supabase.co';
const VARSAYILAN_ANAHTAR = 'sb_publishable_dPkY86OTGnOtTKSOltwRQw_rvYkPGYo';
const SUPABASE_URL = gecerliUrl(temizle(import.meta.env.VITE_SUPABASE_URL)) || VARSAYILAN_URL;
const SUPABASE_ANON_KEY = SUPABASE_URL === VARSAYILAN_URL
  ? VARSAYILAN_ANAHTAR
  : (temizle(import.meta.env.VITE_SUPABASE_ANON_KEY) || VARSAYILAN_ANAHTAR);

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // eslint-disable-next-line no-console
  console.error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY tanımlı değil');
}

export const supabase = createClient(SUPABASE_URL || 'http://localhost', SUPABASE_ANON_KEY || 'anahtar-yok', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
});

const entities = varlikFabrikasi(() => supabase, meta);

async function oturumToken() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || null;
}

function hataMesaji(error) {
  const m = error?.message || '';
  if (/invalid login credentials/i.test(m)) return 'Invalid email or password';
  if (/email not confirmed/i.test(m)) return 'Please verify your email address first';
  if (/user already registered/i.test(m)) return 'An account with this email already exists';
  if (/token has expired or is invalid/i.test(m)) return 'The code or link is invalid or has expired';
  if (/banned/i.test(m)) return 'This account is frozen. Please contact your administrator.';
  if (/rate limit/i.test(m)) return 'Too many attempts. Please wait a minute and try again.';
  return m || 'Something went wrong';
}

// ------------------------------------------------------------------ functions
async function invoke(ad, govde = {}) {
  const token = await oturumToken();
  const okumaMi = /(list|get|status)$/i.test(ad);
  const deneme = okumaMi ? 3 : 1;
  let yanit;
  for (let i = 0; i < deneme; i++) {
    try {
      yanit = await fetch(`${SUPABASE_URL}/functions/v1/${encodeURIComponent(ad)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify(govde ?? {}),
      });
      break;
    } catch (agHatasi) {
      if (i < deneme - 1) { await new Promise((r) => setTimeout(r, 700 * (i + 1))); continue; }
      const e = new VarlikHatasi('Could not reach the server. Check your connection and reload the page.', 0);
      e.cause = agHatasi;
      throw e;
    }
  }
  const metin = await yanit.text();
  let data;
  try { data = metin ? JSON.parse(metin) : null; } catch { data = metin; }
  if (!yanit.ok) {
    const mesaj = (data && (data.error || data.message)) || `${ad} failed (${yanit.status})`;
    const e = new VarlikHatasi(typeof mesaj === 'string' ? mesaj : JSON.stringify(mesaj), yanit.status);
    e.response = { status: yanit.status, data };
    e.data = data;
    throw e;
  }
  return { data, status: yanit.status, headers: Object.fromEntries(yanit.headers.entries()) };
}

// ------------------------------------------------------------------ dosyalar
function guvenliAd(ad) {
  return String(ad || 'file').normalize('NFKD').replace(/[^\w.-]+/g, '_').slice(-120);
}
function yolUret(file) {
  const simdi = new Date();
  return `${simdi.getFullYear()}/${String(simdi.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}-${guvenliAd(file.name)}`;
}

// Özel dosya: file_uri = "ozel/<yol>" — görüntülemek için CreateFileSignedUrl gerekir
async function UploadPrivateFile({ file }) {
  if (!file) throw new VarlikHatasi('No file selected', 400);
  const yol = yolUret(file);
  const { error } = await supabase.storage.from('ozel').upload(yol, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  });
  if (error) throw new VarlikHatasi(error.message, 400);
  return { file_uri: `ozel/${yol}` };
}

async function UploadPublicFile({ file }) {
  if (!file) throw new VarlikHatasi('No file selected', 400);
  const yol = yolUret(file);
  const { error } = await supabase.storage.from('genel').upload(yol, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  });
  if (error) throw new VarlikHatasi(error.message, 400);
  const { data } = supabase.storage.from('genel').getPublicUrl(yol);
  return { file_url: data.publicUrl };
}

async function CreateFileSignedUrl({ file_uri, expires_in = 300 }) {
  const uri = String(file_uri || '');
  const kova = uri.includes('/') ? uri.split('/')[0] : 'ozel';
  const yol = uri.includes('/') ? uri.slice(kova.length + 1) : uri;
  const { data, error } = await supabase.storage.from(kova).createSignedUrl(yol, Number(expires_in) || 300);
  if (error) throw new VarlikHatasi(error.message, error.statusCode === '404' ? 404 : 403);
  return { signed_url: data.signedUrl };
}

const integrations = {
  Core: new Proxy({ UploadPrivateFile, UploadPublicFile, UploadFile: UploadPublicFile, CreateFileSignedUrl }, {
    get(hedef, ad) {
      if (ad in hedef) return hedef[ad];
      return async (args) => (await invoke('core', { islem: ad, ...args })).data;
    },
  }),
};

// ------------------------------------------------------------------ auth
function girisAdresi(donus) {
  const yol = donus ? new URL(donus, window.location.origin) : null;
  const hedef = yol && yol.origin === window.location.origin ? yol.pathname + yol.search : '/';
  return '/login' + (hedef && hedef !== '/' && !hedef.startsWith('/login') ? `?returnTo=${encodeURIComponent(hedef)}` : '');
}

async function girisKaydet() {
  supabase.rpc('giris_kaydet').then(() => {}, () => {});
}

const auth = {
  async me() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new VarlikHatasi('Not signed in', 401);
    let { data, error } = await supabase.from('app_user').select('*').eq('auth_id', user.id).maybeSingle();
    if (error) throw new VarlikHatasi(error.message, 500);
    if (!data) {
      // Tetikleyici kaydı oluşturmadan sorgu gelmiş olabilir; kısa bir süre sonra bir kez daha dene
      await new Promise((r) => setTimeout(r, 800));
      ({ data } = await supabase.from('app_user').select('*').eq('auth_id', user.id).maybeSingle());
    }
    if (!data) {
      const e = new VarlikHatasi('This account is not registered in the app', 403);
      e.reason = 'user_not_registered';
      throw e;
    }
    if (data.disabled) {
      const e = new VarlikHatasi('This account has been disabled', 403);
      e.reason = 'user_disabled';
      throw e;
    }
    const { _extra, auth_id, ...gerisi } = data;
    return { ...(_extra || {}), ...gerisi };
  },
  async updateMe(veri) {
    const ben = await auth.me();
    const izinsiz = ['id', 'email', 'role', 'aktif', 'disabled', 'auth_id', 'allowed_tabs', 'access_status', 'created_date', 'updated_date'];
    const temiz = Object.fromEntries(Object.entries(veri || {}).filter(([k]) => !izinsiz.includes(k)));
    return entities.User.update(ben.id, temiz);
  },
  async isAuthenticated() {
    const { data } = await supabase.auth.getSession();
    return !!data.session;
  },
  async loginViaEmailPassword(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: String(email).trim(), password });
    if (error) throw new VarlikHatasi(hataMesaji(error), 401);
    girisKaydet();
    return { access_token: data.session?.access_token, user: data.user };
  },
  async loginWithProvider(provider, donus = '/') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: new URL(donus || '/', window.location.origin).href },
    });
    if (error) throw new VarlikHatasi(hataMesaji(error), 400);
  },
  // Kayıt: e-postaya 6 haneli doğrulama kodu gider (Supabase "Confirm signup" şablonu {{ .Token }} içerir)
  async register({ email, password, full_name }) {
    const { data, error } = await supabase.auth.signUp({
      email: String(email).trim(),
      password,
      options: { data: full_name ? { full_name } : {}, emailRedirectTo: `${window.location.origin}/` },
    });
    if (error) throw new VarlikHatasi(hataMesaji(error), 400);
    // Aynı e-posta zaten kayıtlıysa Supabase hata vermeden boş kimlikli kullanıcı döndürür
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new VarlikHatasi('An account with this email already exists', 409);
    }
    // E-posta doğrulaması kapalıysa oturum hemen açılır (kod adımı atlanır)
    if (data?.session) girisKaydet();
    return { ok: true, session: !!data?.session, access_token: data?.session?.access_token };
  },
  async verifyOtp({ email, otpCode }) {
    const { data, error } = await supabase.auth.verifyOtp({ email: String(email).trim(), token: String(otpCode).trim(), type: 'email' });
    if (error) throw new VarlikHatasi(hataMesaji(error), 400);
    girisKaydet();
    return { access_token: data.session?.access_token, user: data.user };
  },
  async resendOtp(email) {
    const { error } = await supabase.auth.resend({ type: 'signup', email: String(email).trim() });
    if (error) throw new VarlikHatasi(hataMesaji(error), 400);
  },
  async logout(yonlendir) {
    await supabase.auth.signOut();
    if (yonlendir) window.location.href = '/login';
  },
  redirectToLogin(donus) {
    window.location.href = girisAdresi(donus || window.location.href);
  },
  setToken() { /* Supabase oturumu kendisi saklar */ },
  async resetPasswordRequest(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(String(email).trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new VarlikHatasi(hataMesaji(error), 400);
  },
  // E-postadaki bağlantı: /reset-password?token=<token_hash>&type=recovery|invite
  async resetPassword({ resetToken, newPassword, type }) {
    if (resetToken) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: resetToken, type: type === 'invite' ? 'invite' : 'recovery' });
      if (error) throw new VarlikHatasi(hataMesaji(error), 400);
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new VarlikHatasi(hataMesaji(error), 400);
  },
  async changePassword({ currentPassword, newPassword }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new VarlikHatasi('Not signed in', 401);
    if (currentPassword) {
      const { error: e1 } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
      if (e1) throw new VarlikHatasi('Current password is incorrect', 400);
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new VarlikHatasi(hataMesaji(error), 400);
  },
};

// Kullanıcı daveti sunucu fonksiyonu üzerinden (yalnızca admin)
const users = {
  async inviteUser(email, role = 'user') {
    return (await invoke('manageAppUsers', { action: 'invite', email, role })).data;
  },
};

// Base44 public settings karşılığı (uygulama giriş ekranı için)
const app = {
  async getPublicSettings() {
    return { id: 'vergi-takip', public_settings: {} };
  },
};

export const base44 = { entities, auth, functions: { invoke }, integrations, users, app, supabase };
export default base44;
