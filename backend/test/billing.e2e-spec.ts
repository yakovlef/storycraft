import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import Stripe from 'stripe';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { STRIPE_CLIENT } from './../src/billing/stripe.provider';
import {
  buildCheckoutSession,
  buildInvoice,
  buildSubscription,
  checkoutSessionCompletedEvent,
  invoicePaidEvent,
  subscriptionDeletedEvent,
} from './fixtures/stripe-events';

// Set before the testing module compiles — stripeProvider reads these via getOrThrow.
// ConfigModule.forRoot() already merged .env into process.env at import time, so these
// assignments deliberately win over any real key present there: no test reaches Stripe.
const WEBHOOK_SECRET = 'whsec_e2e_test_secret';
process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
process.env.STRIPE_PRICE_ID = 'price_e2e_123';
process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET;
process.env.JWT_SECRET = 'e2e-test-jwt-secret';
process.env.FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:3000';

const PERIOD_END = 1800000000;
const CUSTOMER_ID = 'cus_e2e_1';
const SUBSCRIPTION_ID = 'sub_e2e_1';

describe('Billing (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwt: JwtService;
  let signer: Stripe;

  let userA: { id: string; email: string };
  let userB: { id: string; email: string };
  let tokenA: string;
  let tokenB: string;

  const stripeMock = {
    webhooks: new Stripe('sk_test_dummy').webhooks,
    billingPortal: { sessions: { create: jest.fn() } },
    checkout: {
      sessions: {
        create: jest.fn() as jest.Mock<
          Promise<{ url: string }>,
          [{ line_items: unknown; client_reference_id: string }]
        >,
        retrieve: jest.fn(),
      },
    },
    subscriptions: { retrieve: jest.fn() },
  };

  /** Signs the payload exactly as Stripe would, then posts the identical bytes. */
  function postWebhook(event: unknown, corrupt = false) {
    const payload = JSON.stringify(event);
    let header = signer.webhooks.generateTestHeaderString({
      payload,
      secret: WEBHOOK_SECRET,
    });
    if (corrupt) {
      header = header.replace(
        /v1=([0-9a-f])/,
        (_m, c: string) => `v1=${c === '0' ? '1' : '0'}`,
      );
    }

    return request(app.getHttpServer())
      .post('/billing/webhook')
      .set('stripe-signature', header)
      .set('content-type', 'application/json')
      .send(payload);
  }

  function activeSubscription(userId: string | undefined = userA?.id) {
    return buildSubscription({
      userId,
      customerId: CUSTOMER_ID,
      subscriptionId: SUBSCRIPTION_ID,
      periodEnd: PERIOD_END,
    });
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(STRIPE_CLIENT)
      .useValue(stripeMock)
      .compile();

    app = moduleFixture.createNestApplication({ rawBody: true });
    await app.init();

    prisma = app.get(PrismaService);
    signer = new Stripe('sk_test_dummy');
    jwt = new JwtService({ secret: process.env.JWT_SECRET });

    userA = await prisma.user.create({
      data: { email: 'billing-a@e2e.test', googleId: 'billing-e2e-a' },
    });
    userB = await prisma.user.create({
      data: { email: 'billing-b@e2e.test', googleId: 'billing-e2e-b' },
    });
    tokenA = jwt.sign({ sub: userA.id, email: userA.email, role: 'USER' });
    tokenB = jwt.sign({ sub: userB.id, email: userB.email, role: 'USER' });
  });

  afterAll(async () => {
    await prisma.subscription.deleteMany({
      where: { userId: { in: [userA.id, userB.id] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [userA.id, userB.id] } },
    });
    await app.close();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await prisma.payment.deleteMany({
      where: { userId: { in: [userA.id, userB.id] } },
    });
    await prisma.subscription.deleteMany({
      where: { userId: { in: [userA.id, userB.id] } },
    });
  });

  async function activateFor(user: { id: string }) {
    stripeMock.subscriptions.retrieve.mockResolvedValue(
      buildSubscription({
        userId: user.id,
        customerId: CUSTOMER_ID,
        subscriptionId: SUBSCRIPTION_ID,
        periodEnd: PERIOD_END,
      }),
    );
    await postWebhook(
      checkoutSessionCompletedEvent(
        buildCheckoutSession({
          userId: user.id,
          customerId: CUSTOMER_ID,
          subscription: SUBSCRIPTION_ID,
        }),
      ),
    ).expect(200);
  }

  describe('payments and portal', () => {
    it('records one Payment row from a signed invoice.paid', async () => {
      await activateFor(userA);

      await postWebhook(
        invoicePaidEvent(
          buildInvoice({ customerId: CUSTOMER_ID, subscriptionId: SUBSCRIPTION_ID }),
        ),
      ).expect(200);

      const rows = await prisma.payment.findMany({ where: { userId: userA.id } });
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ amount: 500, currency: 'usd', status: 'paid' });
      expect(rows[0].paidAt).not.toBeNull();
    });

    it('stays at one row when Stripe redelivers the same invoice', async () => {
      await activateFor(userA);
      const event = invoicePaidEvent(
        buildInvoice({ customerId: CUSTOMER_ID, subscriptionId: SUBSCRIPTION_ID }),
      );

      await postWebhook(event).expect(200);
      await postWebhook(event).expect(200);

      const rows = await prisma.payment.findMany({ where: { userId: userA.id } });
      expect(rows).toHaveLength(1);
    });

    it('scopes GET /billing/payments to the caller', async () => {
      await activateFor(userA);
      await postWebhook(
        invoicePaidEvent(
          buildInvoice({ customerId: CUSTOMER_ID, subscriptionId: SUBSCRIPTION_ID }),
        ),
      ).expect(200);

      const mine = await request(app.getHttpServer())
        .get('/billing/payments')
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);
      expect(mine.body).toHaveLength(1);

      const theirs = await request(app.getHttpServer())
        .get('/billing/payments')
        .set('Authorization', `Bearer ${tokenB}`)
        .expect(200);
      expect(theirs.body).toEqual([]);
    });

    it('answers 200 with empty state for a user who never opened checkout', async () => {
      await request(app.getHttpServer())
        .get('/billing/payments')
        .set('Authorization', `Bearer ${tokenB}`)
        .expect(200)
        .expect([]);
      await request(app.getHttpServer())
        .get('/billing/subscription')
        .set('Authorization', `Bearer ${tokenB}`)
        .expect(200)
        .expect({});
    });

    it('refuses a portal session when there is no subscription', async () => {
      await request(app.getHttpServer())
        .post('/billing/portal')
        .set('Authorization', `Bearer ${tokenB}`)
        .expect(404);
      expect(stripeMock.billingPortal.sessions.create).not.toHaveBeenCalled();
    });

    it('opens a portal session for the caller own Stripe customer', async () => {
      await activateFor(userA);
      stripeMock.billingPortal.sessions.create.mockResolvedValue({
        url: 'https://billing.stripe.com/p/session',
      });

      const res = await request(app.getHttpServer())
        .post('/billing/portal')
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(201);

      expect((res.body as { url: string }).url).toContain('billing.stripe.com');
      const args = stripeMock.billingPortal.sessions.create.mock.calls[0][0] as {
        customer: string;
        return_url: string;
      };
      expect(args.customer).toBe(CUSTOMER_ID);
      expect(args.return_url).toContain('/billing');
    });
  });

  it('accepts a signature-verified webhook with no Authorization header', async () => {
    stripeMock.subscriptions.retrieve.mockResolvedValue(activeSubscription());
    const event = checkoutSessionCompletedEvent(
      buildCheckoutSession({
        userId: userA.id,
        customerId: CUSTOMER_ID,
        subscription: SUBSCRIPTION_ID,
      }),
    );

    await postWebhook(event).expect(200).expect({ received: true });

    const rows = await prisma.subscription.findMany({
      where: { userId: userA.id },
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].stripeSubscriptionId).toBe(SUBSCRIPTION_ID);
    expect(rows[0].status).toBe('active');
    expect(rows[0].currentPeriodEnd).toEqual(new Date(PERIOD_END * 1000));
  });

  it('rejects a tampered signature with 400 and writes nothing', async () => {
    stripeMock.subscriptions.retrieve.mockResolvedValue(activeSubscription());
    const event = checkoutSessionCompletedEvent(
      buildCheckoutSession({
        userId: userA.id,
        customerId: CUSTOMER_ID,
        subscription: SUBSCRIPTION_ID,
      }),
    );

    await postWebhook(event, true).expect(400);

    expect(
      await prisma.subscription.count({
        where: { userId: { in: [userA.id, userB.id] } },
      }),
    ).toBe(0);
    expect(stripeMock.subscriptions.retrieve).not.toHaveBeenCalled();
  });

  it('upserts a cancelled subscription to its terminal status instead of deleting the row', async () => {
    stripeMock.subscriptions.retrieve.mockResolvedValue(activeSubscription());
    await postWebhook(
      checkoutSessionCompletedEvent(
        buildCheckoutSession({
          userId: userA.id,
          customerId: CUSTOMER_ID,
          subscription: SUBSCRIPTION_ID,
        }),
      ),
    ).expect(200);

    const cancelled = buildSubscription({
      userId: userA.id,
      customerId: CUSTOMER_ID,
      subscriptionId: SUBSCRIPTION_ID,
      status: 'canceled',
      periodEnd: PERIOD_END,
    });
    await postWebhook(subscriptionDeletedEvent(cancelled)).expect(200);

    const rows = await prisma.subscription.findMany({
      where: { userId: userA.id },
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('canceled');
    expect(rows[0].stripeCustomerId).toBe(CUSTOMER_ID);
  });

  it('returns only the caller own subscription', async () => {
    stripeMock.subscriptions.retrieve.mockResolvedValue(activeSubscription());
    await postWebhook(
      checkoutSessionCompletedEvent(
        buildCheckoutSession({
          userId: userA.id,
          customerId: CUSTOMER_ID,
          subscription: SUBSCRIPTION_ID,
        }),
      ),
    ).expect(200);

    const asA = await request(app.getHttpServer())
      .get('/billing/subscription')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect((asA.body as { userId: string }).userId).toBe(userA.id);

    const asB = await request(app.getHttpServer())
      .get('/billing/subscription')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(asB.body).toEqual({});
  });

  it('refuses the guarded routes without a bearer token', async () => {
    await request(app.getHttpServer()).get('/billing/subscription').expect(401);
    await request(app.getHttpServer()).post('/billing/checkout').expect(401);
  });

  it('builds checkout from the server-side price id', async () => {
    stripeMock.checkout.sessions.create.mockResolvedValue({
      url: 'https://checkout.stripe.com/c/pay/cs_test',
    });

    const res = await request(app.getHttpServer())
      .post('/billing/checkout')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ priceId: 'price_attacker_controlled' })
      .expect(201);

    expect((res.body as { url: string }).url).toBe(
      'https://checkout.stripe.com/c/pay/cs_test',
    );
    const args = stripeMock.checkout.sessions.create.mock.calls[0][0];
    expect(args.line_items).toEqual([{ price: 'price_e2e_123', quantity: 1 }]);
    expect(args.client_reference_id).toBe(userA.id);
  });

  it('refuses a return-sync for a session belonging to another user', async () => {
    stripeMock.checkout.sessions.retrieve.mockResolvedValue(
      buildCheckoutSession({
        userId: userB.id,
        customerId: CUSTOMER_ID,
        subscription: activeSubscription(userB.id),
      }),
    );

    await request(app.getHttpServer())
      .get('/billing/subscription?session_id=cs_test_other')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);

    expect(
      await prisma.subscription.count({
        where: { userId: { in: [userA.id, userB.id] } },
      }),
    ).toBe(0);
  });

  it('degrades to stored state when the Stripe retrieval fails', async () => {
    stripeMock.checkout.sessions.retrieve.mockRejectedValue(
      new Error('stripe down'),
    );

    await request(app.getHttpServer())
      .get('/billing/subscription?session_id=cs_test_boom')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200)
      .expect({});
  });

  describe('return-sync and webhook convergence', () => {
    function returnSync() {
      stripeMock.checkout.sessions.retrieve.mockResolvedValue(
        buildCheckoutSession({
          userId: userA.id,
          customerId: CUSTOMER_ID,
          subscription: activeSubscription(),
        }),
      );
      return request(app.getHttpServer())
        .get('/billing/subscription?session_id=cs_test_conv')
        .set('Authorization', `Bearer ${tokenA}`)
        .expect(200);
    }

    function webhook() {
      stripeMock.subscriptions.retrieve.mockResolvedValue(activeSubscription());
      return postWebhook(
        checkoutSessionCompletedEvent(
          buildCheckoutSession({
            userId: userA.id,
            customerId: CUSTOMER_ID,
            subscription: SUBSCRIPTION_ID,
          }),
        ),
      ).expect(200);
    }

    async function settledRow() {
      const rows = await prisma.subscription.findMany({
        where: { userId: userA.id },
      });
      expect(rows).toHaveLength(1);
      const row = rows[0];
      return {
        userId: row.userId,
        stripeCustomerId: row.stripeCustomerId,
        stripeSubscriptionId: row.stripeSubscriptionId,
        stripePriceId: row.stripePriceId,
        status: row.status,
        currentPeriodEnd: row.currentPeriodEnd,
      };
    }

    it('converges when return-sync arrives first', async () => {
      await returnSync();
      await webhook();
      expect(await settledRow()).toEqual({
        userId: userA.id,
        stripeCustomerId: CUSTOMER_ID,
        stripeSubscriptionId: SUBSCRIPTION_ID,
        stripePriceId: 'price_test_123',
        status: 'active',
        currentPeriodEnd: new Date(PERIOD_END * 1000),
      });
    });

    it('converges when the webhook arrives first', async () => {
      await webhook();
      await returnSync();
      expect(await settledRow()).toEqual({
        userId: userA.id,
        stripeCustomerId: CUSTOMER_ID,
        stripeSubscriptionId: SUBSCRIPTION_ID,
        stripePriceId: 'price_test_123',
        status: 'active',
        currentPeriodEnd: new Date(PERIOD_END * 1000),
      });
    });
  });
});
