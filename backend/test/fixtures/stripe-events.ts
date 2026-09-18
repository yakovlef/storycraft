import type Stripe from 'stripe';

export type SubscriptionFixture = {
  userId?: string;
  customerId: string;
  subscriptionId: string;
  priceId?: string;
  status?: string;
  periodEnd: number;
};

/**
 * The period end lives inside `items.data[0]`, matching the SDK — building it here
 * means a fixture can never accidentally validate a stale top-level field.
 */
export function buildSubscription({
  userId,
  customerId,
  subscriptionId,
  priceId = 'price_test_123',
  status = 'active',
  periodEnd,
}: SubscriptionFixture): Stripe.Subscription {
  return {
    id: subscriptionId,
    object: 'subscription',
    customer: customerId,
    status,
    metadata: userId ? { userId } : {},
    items: {
      object: 'list',
      has_more: false,
      url: `/v1/subscription_items?subscription=${subscriptionId}`,
      data: [
        {
          id: `si_${subscriptionId}`,
          object: 'subscription_item',
          current_period_start: periodEnd - 30 * 24 * 60 * 60,
          current_period_end: periodEnd,
          price: { id: priceId, object: 'price' },
        },
      ],
    },
  } as unknown as Stripe.Subscription;
}

export function buildCheckoutSession({
  sessionId = 'cs_test_123',
  userId,
  customerId,
  subscription,
}: {
  sessionId?: string;
  userId: string | null;
  customerId: string;
  subscription: string | Stripe.Subscription | null;
}): Stripe.Checkout.Session {
  return {
    id: sessionId,
    object: 'checkout.session',
    client_reference_id: userId,
    customer: customerId,
    mode: 'subscription',
    status: 'complete',
    subscription,
  } as unknown as Stripe.Checkout.Session;
}

function wrapEvent(type: string, object: unknown): Stripe.Event {
  return {
    id: `evt_test_${type.replace(/\W/g, '_')}`,
    object: 'event',
    api_version: '2025-01-01',
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    pending_webhooks: 0,
    request: null,
    type,
    data: { object },
  } as unknown as Stripe.Event;
}

export function checkoutSessionCompletedEvent(
  session: Stripe.Checkout.Session,
): Stripe.Event {
  return wrapEvent('checkout.session.completed', session);
}

export function subscriptionUpdatedEvent(
  sub: Stripe.Subscription,
): Stripe.Event {
  return wrapEvent('customer.subscription.updated', sub);
}

export function subscriptionDeletedEvent(
  sub: Stripe.Subscription,
): Stripe.Event {
  return wrapEvent('customer.subscription.deleted', sub);
}

export function buildInvoice({
  invoiceId = 'in_test_123',
  customerId,
  subscriptionId,
  amount = 500,
  currency = 'usd',
  invoiceUrl = 'https://invoice.stripe.com/test',
  paidAt = 1790000000,
}: {
  invoiceId?: string;
  customerId: string;
  subscriptionId: string;
  amount?: number;
  currency?: string;
  invoiceUrl?: string | null;
  paidAt?: number | null;
}): Stripe.Invoice {
  return {
    id: invoiceId,
    object: 'invoice',
    customer: customerId,
    currency,
    amount_paid: amount,
    amount_due: amount,
    hosted_invoice_url: invoiceUrl,
    status_transitions: { paid_at: paidAt },
    parent: {
      type: 'subscription_details',
      subscription_details: { subscription: subscriptionId },
    },
  } as unknown as Stripe.Invoice;
}

export function invoicePaidEvent(invoice: Stripe.Invoice): Stripe.Event {
  return wrapEvent('invoice.paid', invoice);
}

export function invoicePaymentFailedEvent(invoice: Stripe.Invoice): Stripe.Event {
  return wrapEvent('invoice.payment_failed', invoice);
}
