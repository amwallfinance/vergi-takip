import { createClientFromRequest } from '../_shared/base44.ts';

const DECLARATION_TYPES = [
  'kdv1_declaration',
  'kdv2_declaration',
  'muhtasar_declaration',
  'sgk_declaration',
  'damga_declaration',
  'gecici_vergi_declaration',
  'kurumlar_declaration',
  'kv_artirim_declaration',
  'kdv_artirim_declaration',
  'stok_beyan_declaration',
  'gekap_declaration',
];

const MONTHS_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const trNow = new Date(Date.now() + 3 * 60 * 60 * 1000);
    const periodMonth = Number(body.period_month) || trNow.getUTCMonth() + 1;
    const periodYear = Number(body.period_year) || trNow.getUTCFullYear();
    const periodLabel = `${MONTHS_TR[periodMonth - 1] || periodMonth} ${periodYear}`;

    const companiesPage = await base44.asServiceRole.entities.Company.filter({ status: 'active' }, { limit: 200 });
    const companies = companiesPage.items || [];

    if (companies.length === 0) {
      return Response.json({ sent: 0, missing_count: 0, period: periodLabel, reason: 'no_companies' });
    }

    const docsPage = await base44.asServiceRole.entities.Document.filter(
      { period_year: periodYear, period_month: periodMonth },
      { limit: 500 }
    );
    const docs = docsPage.items || [];
    const covered = new Set(
      docs
        .filter((d) => DECLARATION_TYPES.includes(d.doc_type) && d.status !== 'failed')
        .map((d) => d.company)
    );
    const missing = companies.filter((c) => !covered.has(c.id));

    if (missing.length === 0) {
      return Response.json({ sent: 0, missing_count: 0, period: periodLabel, reason: 'all_covered' });
    }

    const names = missing.map((c) => c.name).filter(Boolean);
    const companiesText = names.length > 25
      ? names.slice(0, 25).join(' · ') + ` · +${names.length - 25}`
      : names.join(' · ');

    const appUrl = (Deno.env.get('APP_URL') || '').replace(/\/+$/, '') || 'https://vergi-takip.vercel.app';

    const dryRun = body.dry_run === true;
    if (dryRun) {
      return Response.json({ dry_run: true, missing_count: missing.length, period: periodLabel, companies: names });
    }

    const allUsers = await base44.asServiceRole.entities.User.list();
    const recipients = (Array.isArray(allUsers) ? allUsers : []).filter(
      (u) => u.email && ['admin', 'accountant'].includes(u.role)
    );

    const sends = await Promise.allSettled(
      recipients.map((u) =>
        base44.asServiceRole.integrations.Core.SendEmail({
          to: u.email,
          template_name: 'MissingDeclarationsReminder',
          category: 'transactional',
          from_name: 'Vergi Takip',
          variables: {
            first_name: u.full_name || u.email,
            period_label: periodLabel,
            missing_count: String(missing.length),
            companies: companiesText,
            app_url: appUrl,
          },
        })
      )
    );

    const sent = sends.filter((r) => r.status === 'fulfilled').length;
    const failed = sends.length - sent;

    return Response.json({
      sent,
      failed,
      missing_count: missing.length,
      period: periodLabel,
      recipients: recipients.map((u) => u.email),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}