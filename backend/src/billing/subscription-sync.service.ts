import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';

function customerIdOf(sub: Stripe.Subscription): string {
  return typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
}

@Injectable()
export class SubscriptionSyncService {
  constructor(private prisma: PrismaService) {}

  /**
   * The single write path for a subscription row. Both the webhook dispatch and
   * the checkout return-sync call this, so the two arrival orders converge.
   */
  async upsertFromStripeSubscription(sub: Stripe.Subscription, userId: string) {
    const item = sub.items.data[0];
    if (!item) {
      throw new Error(`Stripe subscription ${sub.id} has no items`);
    }

    const data = {
      stripeCustomerId: customerIdOf(sub),
      stripeSubscriptionId: sub.id,
      stripePriceId: item.price.id,
      status: sub.status,
      currentPeriodEnd: new Date(item.current_period_end * 1000),
    };

    return this.prisma.subscription.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }

  async resolveUserId(sub: Stripe.Subscription): Promise<string | null> {
    if (sub.metadata?.userId) {
      return sub.metadata.userId;
    }

    const existing = await this.prisma.subscription.findFirst({
      where: { stripeCustomerId: customerIdOf(sub) },
    });
    return existing?.userId ?? null;
  }
}
