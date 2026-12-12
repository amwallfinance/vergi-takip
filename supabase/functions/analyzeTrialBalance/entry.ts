import { createClientFromRequest } from '../_shared/base44.ts';
import { yapayZekaKotasi } from '../_shared/kota.ts';

const ACCOUNT_SCHEMA = {
  type: 'object',
  properties: {
    accounts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          name: { type: 'string' },
          debit: { type: 'number' },
          credit: { type: 'number' }
        },
        required: ['name']
      }
    },
    period_month: { type: 'number' },
    period_year: { type: 'number' },
    notes: { type: 'string' }
  },
  required: ['accounts']
};

const LANG_NAME = { ar: 'Arabic', tr: 'Turkish', en: 'English' };

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const r2 = (value) => Math.round(num(value) * 100) / 100;

function buildChecks(accounts, difference) {
  const checks = [];
  const push = (code, status, detail) => checks.push({ code, status, detail: detail || '' });

  const absDiff = Math.abs(difference);
  push('balance', absDiff <= 0.01 ? 'pass' : absDiff <= 1 ? 'warn' : 'fail', `Δ ${absDiff}`);

  const count = accounts.length;
  push('account_count', count >= 20 ? 'pass' : count >= 5 ? 'warn' : 'fail', String(count));

  const empty = accounts.filter((a) => a.debit === 0 && a.credit === 0).length;
  push('empty_rows', empty === 0 ? 'pass' : empty <= 2 ? 'warn' : 'fail', String(empty));

  const negative = accounts.filter((a) => a.debit < 0 || a.credit < 0).length;
  push('negative_amounts', negative === 0 ? 'pass' : 'fail', String(negative));

  const missingCodes = accounts.filter((a) => !a.code).length;
  push(
    'missing_codes',
    missingCodes === 0 ? 'pass' : missingCodes <= Math.ceil(count * 0.1) ? 'warn' : 'fail',
    String(missingCodes)
  );

  const volume = accounts.reduce((sum, a) => sum + a.debit + a.credit, 0);
  const top = accounts.reduce(
    (best, a) => (a.debit + a.credit > best.debit + best.credit ? a : best),
    { name: '', debit: 0, credit: 0 }
  );
  const share = volume > 0 ? (top.debit + top.credit) / volume : 0;
  push('concentration', share > 0.5 ? 'warn' : 'pass', top.name || '');

  const cash = accounts.filter((a) => /^10[0-4]/.test(a.code || ''));
  const negativeCash = cash.filter((a) => a.debit - a.credit < -0.01).length;
  push('cash_negative', negativeCash > 0 ? 'fail' : 'pass', String(negativeCash));

  const hasVatOut = accounts.some((a) => (a.code || '').startsWith('391'));
  const hasVatIn = accounts.some((a) => (a.code || '').startsWith('191'));
  push(
    'vat_accounts',
    hasVatOut && hasVatIn ? 'pass' : hasVatOut || hasVatIn ? 'warn' : 'fail',
    [hasVatIn ? '191' : '', hasVatOut ? '391' : ''].filter(Boolean).join('+')
  );

  return checks;
}

function scoreOf(checks) {
  const fails = checks.filter((c) => c.status === 'fail').length;
  const warns = checks.filter((c) => c.status === 'warn').length;
  return Math.max(0, Math.min(100, 100 - fails * 12 - warns * 5));
}

function extractionPrompt() {
  return [
    'You are a Turkish accounting engine reading a trial balance (Mizan / Mizan Defteri) of a company.',
    'Return every account line shown in the document as structured data.',
    '',
    'Rules:',
    '- code: the account code (hesap kodu) exactly as printed, digits only (e.g. 100, 102, 120, 191, 391, 600).',
    '- name: the account name in its original Turkish text.',
    '- debit: the debit (BORÇ) amount, credit: the credit (ALACAK) amount.',
    '- Amounts are plain decimals with a dot separator (Turkish "1.234,56" becomes 1234.56). Never include currency symbols.',
    '- Skip header rows, column titles and grand total rows (TOPLAM). Keep individual account lines only.',
    '- If a line has only a balance (KALAN/BORÇ KALAN/ALACAK KALAN) instead of both columns, put the amount in the matching column and 0 in the other.',
    '- Return at most 400 lines; if there are more, keep the largest amounts and say so in notes.',
    '- period_month and period_year: the period the trial balance covers, from the document header. Use 0 when unknown.',
    '- notes: short notes in Turkish about unreadable or missing parts, otherwise an empty string.'
  ].join('\n');
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const kotaAsildi = await yapayZekaKotasi(base44, user);
    if (kotaAsildi) return kotaAsildi;

    const { trial_balance_id, lang } = await req.json().catch(() => ({}));
    if (!trial_balance_id) return Response.json({ error: 'trial_balance_id is required' }, { status: 400 });

    const record = await base44.entities.TrialBalance.get(trial_balance_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!record) return Response.json({ error: 'Not found' }, { status: 404 });
    if (!record.file_uri) return Response.json({ error: 'Trial balance has no file' }, { status: 400 });

    await base44.entities.TrialBalance.update(trial_balance_id, { status: 'analyzing' });

    try {
      const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
        file_uri: record.file_uri,
        expires_in: 900
      });

      const extracted = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: extractionPrompt(),
        file_urls: [signed_url],
        response_json_schema: ACCOUNT_SCHEMA
      });

      const data = typeof extracted === 'string' ? JSON.parse(extracted) : extracted || {};

      const accounts = (Array.isArray(data.accounts) ? data.accounts : [])
        .map((a) => ({
          code: String(a.code || '').trim(),
          name: String(a.name || '').trim(),
          debit: r2(a.debit),
          credit: r2(a.credit)
        }))
        .filter((a) => a.name || a.debit || a.credit);

      if (!accounts.length) {
        await base44.entities.TrialBalance.update(trial_balance_id, {
          status: 'failed',
          notes: 'No account lines could be read from the file'
        });
        return Response.json({ error: 'No account lines could be read from the file' }, { status: 422 });
      }

      const totalDebit = r2(accounts.reduce((sum, a) => sum + a.debit, 0));
      const totalCredit = r2(accounts.reduce((sum, a) => sum + a.credit, 0));
      const difference = r2(totalDebit - totalCredit);

      const checks = buildChecks(accounts, difference);
      const score = scoreOf(checks);
      const signal = score >= 90 ? 'green' : score >= 70 ? 'yellow' : 'red';

      const company = record.company
        ? await base44.entities.Company.get(record.company).catch(() => null)
        : null;

      const topLines = [...accounts]
        .sort((a, b) => b.debit + b.credit - (a.debit + a.credit))
        .slice(0, 15)
        .map((a) => `${a.code} ${a.name}: borç ${a.debit}, alacak ${a.credit}`)
        .join('\n');

      const checkLines = checks.map((c) => `- ${c.code}: ${c.status} (${c.detail})`).join('\n');

      const opinionPrompt = [
        `You are a senior Turkish certified public accountant (SMMM) reviewing a client's trial balance (mizan).`,
        `Company: ${company && company.name ? company.name : 'the client'}.`,
        `Accounts: ${accounts.length}. Total debit: ${totalDebit}. Total credit: ${totalCredit}. Difference: ${difference}.`,
        '',
        'Largest account lines:',
        topLines,
        '',
        'Automated findings:',
        checkLines,
        '',
        `Write a professional opinion in ${LANG_NAME[lang] || 'Arabic'} of at most 170 words.`,
        'State clearly whether the trial balance is arithmetically balanced, name the most important findings,',
        'and give 2-3 concrete recommended actions for the accountant. Plain prose only: no headings,',
        'no markdown, no bullet lists, no greetings.'
      ].join('\n');

      const opinionResult = await base44.asServiceRole.integrations.Core.InvokeLLM({ prompt: opinionPrompt });
      const opinion = typeof opinionResult === 'string' ? opinionResult.trim() : '';

      const updated = await base44.entities.TrialBalance.update(trial_balance_id, {
        status: 'ready',
        accounts,
        account_count: accounts.length,
        period_month: Number(data.period_month) || record.period_month || null,
        period_year: Number(data.period_year) || record.period_year || null,
        total_debit: totalDebit,
        total_credit: totalCredit,
        difference,
        checks,
        score,
        signal,
        opinion,
        notes: String(data.notes || '').trim()
      });

      return Response.json({ trial_balance: updated });
    } catch (error) {
      await base44.entities.TrialBalance.update(trial_balance_id, {
        status: 'failed',
        notes: error.message || 'Analysis failed'
      }).catch(() => null);
      return Response.json({ error: 'Analysis failed', details: error.message }, { status: 502 });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}