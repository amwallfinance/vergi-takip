import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import Stripe from 'npm:stripe@17';
import { secrets } from 'base44:runtime';

const STATUS = {
  active: 'active',
  trialing: 'trialing',
  past_due: 'past_due',
  canceled: 'canceled',
  unpaid: 'unpaid',
  incomplete: 'incomplete',
  incomplete_expired: 'canceled',
  paused: 'canceled',
};

async function saveSubscription(base44, sub) {
  const meta = sub.metadata || {};
  const userId = meta.user_id;
  if (!userId) {
    console.warn('subscription without user_id metadata', sub.id);
    return;
  }
  const data = {
    user_id: userId,
    user_email: sub.customer_email || '',
    plan: meta.plan || 'starter',
    billing_cycle: meta.cycle === 'annual' ? 'annual' : 'monthly',
    status: STATUS[sub.status] || 'incomplete',
    amount: sub.items?.data?.[0]?.price?.unit_amount ? sub.items.data[0].price.unit_amount / 100 : 0,
    currency: sub.currency || 'try',
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
    stripe_subscription_id: sub.id,
    current_period_end: sub.current_period_end
      ? new Date(sub.current_period_end * 1000).toISOString().slice(0, 10)
      : undefined,
    cancel_at_period_end: !!sub.cancel_at_period_end,
  };

  const existing = await base44.asServiceRole.entities.Subscription.filter(
    { stripe_subscription_id: sub.id },
    { limit: 1 }
  );
  if (existing.items?.length) {
    await base44.asServiceRole.entities.Subscription.update(existing.items[0].id, data);
    return;
  }
  const byUser = await base44.asServiceRole.entities.Subscription.filter({ user_id: userId }, { limit: 1 });
  if (byUser.items?.length) {
    await base44.asServiceRole.entities.Subscription.update(byUser.items[0].id, data);
    return;
  }
  await base44.asServiceRole.entities.Subscription.create(data);
}

export default async function (req) {
  try {
    createClientFromRequest(req);

    const body = await req.text();
    const signature = req.headers.get('stripe-signature');
    if (!signature) return Response.json({ error: 'Missing signature' }, { status: 400 });

    const stripe = new Stripe(secrets.get('STRIPE_SECRET_KEY'));
    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        body,
        signature,
        secrets.get('STRIPE_WEBHOOK_SECRET')
      );
    } catch (err) {
      console.error('Stripe signature verification failed', err.message);
      return Response.json({ error: 'Invalid signature' }, { status: 400 });
    }

    if (event.data?.object?.metadata?.base44_test_checkout === 'true') {
      return Response.json({ received: true, skipped: 'test_checkout' });
    }

    const base44 = createClientFromRequest(req);

    if (
      event.type === 'customer.subscription.created' ||
      event.type === 'customer.subscription.updated'
    ) {
      await saveSubscription(base44, event.data.object);
    } else if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object;
      const data = {
        status: 'canceled',
        cancel_at_period_end: false,
        stripe_subscription_id: sub.id,
      };
      const existing = await base44.asServiceRole.entities.Subscription.filter(
        { stripe_subscription_id: sub.id },
        { limit: 1 }
      );
      if (existing.items?.length) {
        await base44.asServiceRole.entities.Subscription.update(existing.items[0].id, data);
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('stripeSubscriptionWebhook failed', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}