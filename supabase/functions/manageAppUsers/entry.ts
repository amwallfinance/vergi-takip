// Kullanıcı daveti (Base44 users.inviteUser karşılığı) — yalnızca admin.
// app_user kaydı seçilen rolle önceden açılır; davet e-postasındaki bağlantı /reset-password sayfasına gelir,
// kullanıcı şifresini belirler. Giriş hesabı oluşunca kimlik tetikleyicisi auth_id'yi bu kayda bağlar.
import { createClientFromRequest } from '../_shared/base44.ts';

const ROLES = ['admin', 'accountant', 'client'];

export default async function (req: Request) {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me();
  if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

  const body: any = await req.json().catch(() => ({}));
  if (body.action !== 'invite') return Response.json({ error: 'Unknown action' }, { status: 400 });

  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'Invalid email' }, { status: 400 });
  const role = ROLES.includes(body.role) ? body.role : 'client';

  const sb = base44.asServiceRole.supabase;
  const { data: mevcut } = await sb.from('app_user').select('id, auth_id').eq('email', email).maybeSingle();
  if (mevcut?.auth_id) return Response.json({ error: 'This user already has an account' }, { status: 409 });
  if (mevcut) await sb.from('app_user').update({ role }).eq('id', mevcut.id);
  else {
    const { error } = await sb.from('app_user').insert({ email, role });
    if (error) return Response.json({ error: error.message }, { status: 400 });
  }

  const appUrl = (Deno.env.get('APP_URL') || '').replace(/\/+$/, '');
  const { error } = await sb.auth.admin.inviteUserByEmail(email, {
    redirectTo: appUrl ? `${appUrl}/reset-password?type=invite` : undefined,
  });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true, email, role });
}
