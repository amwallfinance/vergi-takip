import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';

// Server-owned price catalog — the buyer only picks a plan id and a cycle.
const PRICES = {
  starter: {
    monthly: 'price_1UdrvhL5iBuqy8CeiUmu1xeY',
    annual: 'price_1UdrvhL5iBuqy8CemFGjs1pY',
  },
  professional: {
    monthly: 'price_1UdrviL5iBuqy8Ce74Elzmes',
    annual: 'price_1UdrviL5iBuqy8CedtzjKGbR',
  },
  enterprise: {
    monthly: 'price_1UdrviL5iBuqy8CeKnhgIc7a',
    annual: 'price_1UdrviL5iBuqy8Ce1btkhsib',
  },
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { plan, cycle } = await req.json().catch(() => ({}));
    if (!PRICES[plan]) return Response.json({ error: 'Invalid plan' }, { status: 400 });
    if (cycle !== 'monthly' && cycle !== 'annual') {
      return Response.json({ error: 'Invalid billing cycle' }, { status: 400 });
    }

    const appUrl = req.headers.get('X-Base44-App-Url');
    if (!appUrl) return Response.json({ error: 'Missing app URL header' }, { status: 500 });
    const origin = appUrl.replace(/\/$/, '');

    const appId = secrets.get('BASE44_APP_ID') || '';
    const params = new URLSearchParams();
    params.set('mode', 'subscription');
    params.set('line_items[0][price]', PRICES[plan][cycle]);
    params.set('line_items[0][quantity]', '1');
    params.set('customer_email', user.email);
    params.set('client_reference_id', user.id);
    params.set('success_url', `${origin}/plans?checkout=success`);
    params.set('cancel_url', `${origin}/plans?checkout=cancel`);
    params.set('metadata[base44_app_id]', appId);
    params.set('metadata[user_id]', user.id);
    params.set('metadata[plan]', plan);
    params.set('metadata[cycle]', cycle);
    params.set('subscription_data[metadata][base44_app_id]', appId);
    params.set('subscription_data[metadata][user_id]', user.id);
    params.set('subscription_data[metadata][plan]', plan);
    params.set('subscription_data[metadata][cycle]', cycle);

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secrets.get('STRIPE_SECRET_KEY')}`,
        'Stripe-Version': '2025-10-29.clover',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': crypto.randomUUID(),
      },
      body: params,
      signal: AbortSignal.timeout(15000),
    });
    const session = await res.json();
    if (!res.ok) {
      console.error('Stripe checkout error', session?.error?.message);
      return Response.json({ error: session?.error?.message || 'Checkout failed' }, { status: 400 });
    }

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('createSubscriptionCheckout failed', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}