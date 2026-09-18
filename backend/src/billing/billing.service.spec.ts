import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { BillingService } from './billing.service';
import { STRIPE_CLIENT } from './stripe.provider';
import { SubscriptionSyncService } from './subscription-sync.service';
import { PaymentsService } from './payments.service';
import { MailService } from './mail.service';

const CONFIG: Record<string, string> = {
  STRIPE_SECRET_KEY: 'sk_test_dummy',
  STRIPE_PRICE_ID: 'price_server_side',
  STRIPE_WEBHOOK_SECRET: 'whsec_dummy',
  FRONTEND_URL: 'http://localhost:3000',
};

type CheckoutArgs = {
  mode: string;
  line_items: { price: string; quantity: number }[];
  client_reference_id: string;
  subscription_data: { metadata: { userId: string } };
  customer?: string;
  customer_email?: string;
  success_url: string;
  cancel_url: string;
};

describe('BillingService', () => {
  let service: BillingService;
  let prisma: {
    subscription: {
      findUnique: jest.Mock<
        Promise<{ stripeCustomerId: string } | null>,
        [unknown]
      >;
    };
  };
  let stripe: {
    checkout: {
      sessions: {
        create: jest.Mock<Promise<{ url: string }>, [CheckoutArgs]>;
        retrieve: jest.Mock;
      };
    };
    subscriptions: { retrieve: jest.Mock };
    billingPortal: { sessions: { create: jest.Mock } };
  };
  let sync: {
    upsertFromStripeSubscription: jest.Mock;
    resolveUserId: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      subscription: { findUnique: jest.fn(() => Promise.resolve(null)) },
    };
    stripe = {
      checkout: {
        sessions: {
          create: jest.fn(() =>
            Promise.resolve({ url: 'https://checkout.stripe.com/x' }),
          ),
          retrieve: jest.fn(),
        },
      },
      subscriptions: { retrieve: jest.fn() },
      billingPortal: { sessions: { create: jest.fn() } },
    };
    sync = {
      upsertFromStripeSubscription: jest.fn().mockResolvedValue(undefined),
      resolveUserId: jest.fn().mockResolvedValue('user-1'),
    };

    const module = await Test.createTestingModule({
      providers: [
        BillingService,
        { provide: PrismaService, useValue: prisma },
        { provide: STRIPE_CLIENT, useValue: stripe },
        { provide: SubscriptionSyncService, useValue: sync },
        {
          provide: PaymentsService,
          useValue: { recordPayment: jest.fn(), findAllForUser: jest.fn() },
        },
        { provide: MailService, useValue: { sendReceipt: jest.fn() } },
        {
          provide: ConfigService,
          useValue: { getOrThrow: (k: string) => CONFIG[k] },
        },
      ],
    }).compile();

    service = module.get(BillingService);
  });

  describe('createCheckoutSession', () => {
    it('uses the server-side price id and the caller id, ignoring any client input', async () => {
      await service.createCheckoutSession('user-1', 'a@example.com');

      const args: CheckoutArgs =
        stripe.checkout.sessions.create.mock.calls[0][0];
      expect(args.mode).toBe('subscription');
      expect(args.line_items).toEqual([
        { price: 'price_server_side', quantity: 1 },
      ]);
      expect(args.client_reference_id).toBe('user-1');
      expect(args.subscription_data).toEqual({
        metadata: { userId: 'user-1' },
      });
    });

    it('sends the Stripe template token literally in success_url', async () => {
      await service.createCheckoutSession('user-1', 'a@example.com');

      const args: CheckoutArgs =
        stripe.checkout.sessions.create.mock.calls[0][0];
      expect(args.success_url).toBe(
        'http://localhost:3000/billing?session_id={CHECKOUT_SESSION_ID}',
      );
      expect(args.cancel_url).toBe('http://localhost:3000/billing');
    });

    it('passes customer_email when the caller has no subscription row', async () => {
      await service.createCheckoutSession('user-1', 'a@example.com');

      const args: CheckoutArgs =
        stripe.checkout.sessions.create.mock.calls[0][0];
      expect(args.customer_email).toBe('a@example.com');
      expect(args.customer).toBeUndefined();
    });

    it('reuses an existing Stripe customer instead of creating a second one', async () => {
      prisma.subscription.findUnique.mockResolvedValue({
        stripeCustomerId: 'cus_existing',
      });

      await service.createCheckoutSession('user-1', 'a@example.com');

      const args: CheckoutArgs =
        stripe.checkout.sessions.create.mock.calls[0][0];
      expect(args.customer).toBe('cus_existing');
      expect(args.customer_email).toBeUndefined();
    });
  });

  describe('syncFromCheckoutSession', () => {
    const subscription = { id: 'sub_1' } as unknown as Stripe.Subscription;

    it('expands the subscription on retrieve', async () => {
      stripe.checkout.sessions.retrieve.mockResolvedValue({
        client_reference_id: 'user-1',
        subscription,
      });

      await service.syncFromCheckoutSession('cs_test_1', 'user-1');

      expect(stripe.checkout.sessions.retrieve).toHaveBeenCalledWith(
        'cs_test_1',
        {
          expand: ['subscription'],
        },
      );
      expect(sync.upsertFromStripeSubscription).toHaveBeenCalledWith(
        subscription,
        'user-1',
      );
    });

    it('refuses a session belonging to another user and writes nothing', async () => {
      stripe.checkout.sessions.retrieve.mockResolvedValue({
        client_reference_id: 'someone-else',
        subscription,
      });

      await expect(
        service.syncFromCheckoutSession('cs_test_1', 'user-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(sync.upsertFromStripeSubscription).not.toHaveBeenCalled();
    });

    it('tolerates a session with no subscription attached', async () => {
      stripe.checkout.sessions.retrieve.mockResolvedValue({
        client_reference_id: 'user-1',
        subscription: null,
      });

      await expect(
        service.syncFromCheckoutSession('cs_test_1', 'user-1'),
      ).resolves.toBeUndefined();
      expect(sync.upsertFromStripeSubscription).not.toHaveBeenCalled();
    });

    it('does not upsert from an unexpanded string subscription', async () => {
      stripe.checkout.sessions.retrieve.mockResolvedValue({
        client_reference_id: 'user-1',
        subscription: 'sub_1',
      });

      await service.syncFromCheckoutSession('cs_test_1', 'user-1');

      expect(sync.upsertFromStripeSubscription).not.toHaveBeenCalled();
    });
  });

  describe('createPortalSession', () => {
    it('opens the portal for the caller own stored customer', async () => {
      prisma.subscription.findUnique.mockResolvedValue({
        stripeCustomerId: 'cus_stored',
      });
      stripe.billingPortal.sessions.create.mockResolvedValue({
        url: 'https://billing.stripe.com/p/x',
      });

      await expect(service.createPortalSession('user-1')).resolves.toEqual({
        url: 'https://billing.stripe.com/p/x',
      });

      const args = stripe.billingPortal.sessions.create.mock.calls[0][0] as {
        customer: string;
        return_url: string;
      };
      expect(args.customer).toBe('cus_stored');
      expect(args.return_url).toBe('http://localhost:3000/billing');
    });

    it('404s and calls Stripe not at all when there is no subscription', async () => {
      await expect(service.createPortalSession('user-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(stripe.billingPortal.sessions.create).not.toHaveBeenCalled();
    });
  });
});
