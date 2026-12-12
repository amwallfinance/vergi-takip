import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const CONNECTOR_ID = '6afc5e13a87177e7a80ecd5d';

const TYPE_LABELS = {
  kdv: 'KDV Beyanı',
  muhtasar: 'Muhtasar ve Prim Hizmet Beyanı',
  sgk: 'SGK Bildirgesi',
  gecici_vergi: 'Geçici Vergi Beyanı',
};

const MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

function nextDay(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function money(value) {
  const n = Number(value) || 0;
  return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let accessToken;
    try {
      const conn = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
      accessToken = conn?.accessToken;
    } catch (e) {
      return Response.json({ error: 'not_connected' }, { status: 409 });
    }
    if (!accessToken) return Response.json({ error: 'not_connected' }, { status: 409 });

    const todayIso = new Date().toISOString().slice(0, 10);
    const horizonIso = new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const [obligationsPage, companiesPage] = await Promise.all([
      base44.entities.TaxObligation.filter(
        {
          status: { $in: ['pending', 'partial'] },
          due_date: { $gte: todayIso, $lte: horizonIso },
        },
        { limit: 200 }
      ),
      base44.entities.Company.filter({}, { limit: 200 }),
    ]);

    const obligations = obligationsPage.items || [];
    const companyMap = {};
    (companiesPage.items || []).forEach((c) => {
      companyMap[c.id] = c.name;
    });

    if (obligations.length === 0) {
      return Response.json({ created: 0, skipped: 0, total: 0 });
    }

    const authHeader = { Authorization: `Bearer ${accessToken}` };
    const listUrl =
      'https://www.googleapis.com/calendar/v3/calendars/primary/events' +
      `?timeMin=${todayIso}T00:00:00Z&timeMax=${horizonIso}T23:59:59Z` +
      '&singleEvents=true&maxResults=250';

    const existingIds = new Set();
    try {
      const listRes = await fetch(listUrl, { headers: authHeader, signal: AbortSignal.timeout(15000) });
      if (listRes.ok) {
        const listData = await listRes.json();
        (listData.items || []).forEach((ev) => {
          const id = ev?.extendedProperties?.private?.base44ObligationId;
          if (id) existingIds.add(id);
        });
      }
    } catch (e) {
      // list failure should not block creating events
    }

    const pending = obligations.filter((ob) => ob.id && ob.due_date && !existingIds.has(ob.id));

    let created = 0;
    let failed = 0;

    for (let i = 0; i < pending.length; i += 5) {
      const chunk = pending.slice(i, i + 5);
      const results = await Promise.allSettled(
        chunk.map((ob) => {
          const company = companyMap[ob.company] || '';
          const label = TYPE_LABELS[ob.obligation_type] || ob.obligation_type;
          const period = `${MONTHS[(ob.period_month || 1) - 1] || ob.period_month} ${ob.period_year || ''}`.trim();
          const amount = Number(ob.amount_due) || 0;
          const summary = `${label} · ${company}`.trim();
          const description = [
            `Dönem: ${period}`,
            `Son ödeme: ${ob.due_date.split('-').reverse().join('.')}`,
            amount > 0 ? `Tutar: ${money(amount)} TL` : null,
            ob.notes ? `Not: ${ob.notes}` : null,
          ]
            .filter(Boolean)
            .join('\n');

          return fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
            method: 'POST',
            headers: { ...authHeader, 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(15000),
            body: JSON.stringify({
              summary,
              description,
              start: { date: ob.due_date },
              end: { date: nextDay(ob.due_date) },
              extendedProperties: { private: { base44ObligationId: ob.id } },
            }),
          }).then((res) => {
            if (!res.ok) throw new Error(`Calendar insert failed: ${res.status}`);
            return res.json();
          });
        })
      );
      results.forEach((r) => {
        if (r.status === 'fulfilled') created += 1;
        else failed += 1;
      });
    }

    return Response.json({
      created,
      skipped: obligations.length - pending.length,
      failed,
      total: obligations.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}