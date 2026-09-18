import { Inject, Injectable, Logger } from '@nestjs/common';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { STRIPE_CLIENT } from './stripe.provider';
import { SubscriptionSyncService } from './subscription-sync.service';

function customerIdOf(invoice: Stripe.Invoice): string | null {
  const customer = invoice.customer;
  if (!customer) return null;
  return typeof customer === 'string' ? customer : customer.id;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(STRIPE_CLIENT) private stripe: Stripe,
    private subscriptionSync: SubscriptionSyncService,
  ) {}

  /**
   * An invoice can legitimately arrive before its subscription row exists, so an
   * unresolved user falls back to the Stripe subscription's metadata rather than
   * dropping the transaction.
   */
  private async resolveUserId(invoice: Stripe.Invoice): Promise<string | null> {
    const stripeCustomerId = customerIdOf(invoice);
    if (stripeCustomerId) {
      const existing = await this.prisma.subscription.findFirst({
        where: { stripeCustomerId },
      });
      if (existing) return existing.userId;
    }

    // Guard on the parent type: the field it replaced is deprecated and reads as
    // undefined on current API versions.
    const parent = invoice.parent;
    if (parent?.type !== 'subscription_details') return null;

    const ref = parent.subscription_details?.subscription;
    const subscriptionId = typeof ref === 'string' ? ref : ref?.id;
    if (!subscriptionId) return null;

    const sub = await this.stripe.subscriptions.retrieve(subscriptionId);
    const userId = sub.metadata?.userId;
    if (!userId) return null;

    await this.subscriptionSync.upsertFromStripeSubscription(sub, userId);
    return userId;
  }

  async recordPayment(invoice: Stripe.Invoice, status: 'paid' | 'failed') {
    if (!invoice.id) {
      this.logger.warn('Invoice event carried no invoice id — skipped');
      return;
    }

    const userId = await this.resolveUserId(invoice);
    if (!userId) {
      // Never throw: a 5xx makes Stripe retry an event that cannot succeed.
      this.logger.warn(`Invoice ${invoice.id} could not be attributed to a user`);
      return;
    }

    const paidAt = invoice.status_transitions?.paid_at;

    try {
      await this.prisma.payment.create({
        data: {
          userId,
          stripeInvoiceId: invoice.id,
          amount: status === 'paid' ? invoice.amount_paid : invoice.amount_due,
          currency: invoice.currency,
          status,
          invoiceUrl: invoice.hosted_invoice_url ?? null,
          paidAt: status === 'paid' && paidAt ? new Date(paidAt * 1000) : null,
        },
      });
    } catch (error) {
      // P2002 on stripeInvoiceId is a webhook redelivery — the unique constraint
      // is the whole deduplication mechanism.
      if ((error as { code?: string }).code === 'P2002') return;
      throw error;
    }
  }

  /**
   * Two order keys: createdAt is non-null on every row, and the id tiebreak makes
   * the sequence a total order so repeated calls return the identical order.
   * Not ordered by paidAt — it is null on failed rows.
   */
  findAllForUser(userId: string) {
    return this.prisma.payment.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }
}
