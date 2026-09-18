import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { STRIPE_CLIENT } from './stripe.provider';
import { SubscriptionSyncService } from './subscription-sync.service';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    @Inject(STRIPE_CLIENT) private stripe: Stripe,
    private subscriptionSync: SubscriptionSyncService,
  ) {}

  async createCheckoutSession(userId: string, email: string) {
    const existing = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    const frontendUrl = this.config.getOrThrow<string>('FRONTEND_URL');

    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [
        {
          price: this.config.getOrThrow<string>('STRIPE_PRICE_ID'),
          quantity: 1,
        },
      ],
      client_reference_id: userId,
      subscription_data: { metadata: { userId } },
      ...(existing
        ? { customer: existing.stripeCustomerId }
        : { customer_email: email }),
      // {CHECKOUT_SESSION_ID} is a Stripe template token — it must reach Stripe literally.
      success_url: `${frontendUrl}/billing?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/billing`,
    });

    return { url: session.url };
  }

  async handleWebhook(rawBody: Buffer | undefined, signature: string) {
    if (!rawBody) {
      throw new BadRequestException('Missing webhook payload');
    }

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET'),
      );
    } catch {
      // Never log the body or the secret — only that verification failed.
      this.logger.warn('Stripe webhook signature verification failed');
      throw new BadRequestException('Invalid webhook signature');
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const subscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription?.id;
        if (session.client_reference_id && subscriptionId) {
          const sub = await this.stripe.subscriptions.retrieve(subscriptionId);
          await this.subscriptionSync.upsertFromStripeSubscription(
            sub,
            session.client_reference_id,
          );
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        // A cancelled subscription is upserted to its terminal status, never deleted —
        // dropping the row would strand the Customer Portal with no customer id.
        const sub = event.data.object;
        const userId = await this.subscriptionSync.resolveUserId(sub);
        if (userId) {
          await this.subscriptionSync.upsertFromStripeSubscription(sub, userId);
        }
        break;
      }
      default:
        break;
    }

    return { received: true };
  }

  async syncFromCheckoutSession(sessionId: string, userId: string) {
    const session = await this.stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription'],
    });

    // The session id arrives from an editable query string — without this check one
    // user could sync another user's subscription onto their own account.
    if (session.client_reference_id !== userId) {
      throw new ForbiddenException(
        'Checkout session does not belong to caller',
      );
    }

    const sub = session.subscription;
    if (!sub || typeof sub === 'string') {
      return;
    }

    await this.subscriptionSync.upsertFromStripeSubscription(sub, userId);
  }

  getSubscription(userId: string) {
    return this.prisma.subscription.findUnique({ where: { userId } });
  }
}
