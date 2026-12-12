import { createClientFromRequest } from '../_shared/base44.ts';

const SALES_TYPES = ['sales_invoice', 'retail_receipt'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { company_id } = await req.json().catch(() => ({}));
    if (!company_id) return Response.json({ error: 'company_id is required' }, { status: 400 });

    const sr = base44.asServiceRole;
    const company = await sr.entities.Company.get(company_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!company) return Response.json({ error: 'Company not found' }, { status: 404 });

    const isStaff = user.role === 'admin' || user.role === 'accountant';
    // Müşteri: kendi eklediği şirket veya client_users listesinde olduğu şirket
    const isClient = company.created_by_id === user.id || (company.client_users || []).includes(user.id);
    if (!isStaff && !isClient) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const [docsByType, docs, obligations, tasks, openTasks] = await Promise.all([
      sr.entities.Document.aggregate({
        query: { company: company_id },
        groupBy: 'doc_type',
        sum: ['total_amount', 'kdv_amount'],
      }),
      sr.entities.Document.filter({ company: company_id }, { sort: '-created_date', limit: 6 }),
      sr.entities.TaxObligation.filter(
        { company: company_id, status: { $ne: 'paid' } },
        { sort: 'due_date', limit: 6 }
      ),
      sr.entities.Task.filter(
        { company: company_id, status: { $ne: 'done' } },
        { sort: 'due_date', limit: 6 }
      ),
      sr.entities.Task.count({ company: company_id, status: { $ne: 'done' } }),
    ]);

    let sales = 0;
    let vat = 0;
    let docCount = 0;
    for (const row of docsByType.rows || []) {
      docCount += row.count || 0;
      if (SALES_TYPES.includes(row.doc_type)) {
        sales += row.sum_total_amount || 0;
        vat += row.sum_kdv_amount || 0;
      }
    }

    const remainingDue = (obligations.items || []).reduce(
      (sum, o) =>
        sum + Math.max((o.amount_due || 0) + (o.penalty_amount || 0) - (o.paid_amount || 0), 0),
      0
    );

    return Response.json({
      company: {
        id: company.id,
        name: company.name,
        vkn: company.vkn,
        tax_office: company.tax_office,
        company_type: company.company_type,
        status: company.status,
        muhtasar_period: company.muhtasar_period,
        sgk_workplace_no: company.sgk_workplace_no,
        activity_code: company.activity_code,
        capital_amount: company.capital_amount,
        partners: company.partners || [],
        notes: company.notes,
      },
      metrics: {
        sales,
        vat,
        remaining_due: remainingDue,
        doc_count: docCount,
        open_tasks: openTasks,
      },
      deadlines: (obligations.items || []).map((o) => ({
        id: o.id,
        obligation_type: o.obligation_type,
        period_month: o.period_month,
        period_year: o.period_year,
        due_date: o.due_date,
        amount_due: o.amount_due,
      })),
      documents: (docs.items || []).map((d) => ({
        id: d.id,
        doc_type: d.doc_type,
        doc_date: d.doc_date,
        total_amount: d.total_amount,
        status: d.status,
      })),
      tasks: (tasks.items || []).map((task) => ({
        id: task.id,
        title: task.title,
        due_date: task.due_date,
        priority: task.priority,
      })),
    });
  } catch (error) {
    console.error('getCompanyPanel failed', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}