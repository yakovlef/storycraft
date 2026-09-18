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
  buildSubscription,
  checkoutSessionCompletedEvent,
  subscriptionDeletedEvent,
  subscriptionUpdatedEvent,
} from './fixtures/stripe-events';

const WEBHOOK_SECRET = 'whsec_payment_flow_secret';
// The real test-mode price from the Stripe Dashboard, so the spec exercises the
// same value production config will carry.
const PRICE_ID = 'price_1UH2iT9y5RXB0Unld1bkfwGh';
const CUSTOMER_ID = 'cus_payment_flow';
const SUBSCRIPTION_ID = 'sub_payment_flow';
const PERIOD_END = 1800000000;

process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
process.env.STRIPE_PRICE_ID = PRICE_ID;
process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET;
process.env.JWT_SECRET = 'e2e-test-jwt-secret';
process.env.FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:3000';

/**
 * The whole money path as one ordered journey: an unsubscribed user is blocked,
 * pays, gets unblocked, cancels, and is blocked again — with every Stripe call
 * mocked and every webhook genuinely HMAC-signed. No network, no AI spend.
 */
describe('Payment flow (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signer: Stripe;

  let userId: string;
  let token: string;
  let characterId: string;
  let storyTypeId: string;
  let bookWithoutCharacterId: string;

  const createdBookIds: string[] = [];

  const stripeMock = {
    webhooks: new Stripe('sk_test_dummy').webhooks,
    checkout: {
      sessions: {
        create: jest.fn() as jest.Mock<
          Promise<{ id: string; url: string }>,
          [Record<string, unknown>]
        >,
        retrieve: jest.fn(),
      },
    },
    subscriptions: { retrieve: jest.fn() },
  };

  function subscriptionAt(status: string) {
    return buildSubscription({
      userId,
      customerId: CUSTOMER_ID,
      subscriptionId: SUBSCRIPTION_ID,
      priceId: PRICE_ID,
      status,
      periodEnd: PERIOD_END,
    });
  }

  function deliverWebhook(event: unknown) {
    const payload = JSON.stringify(event);
    const header = signer.webhooks.generateTestHeaderString({
      payload,
      secret: WEBHOOK_SECRET,
    });
    return request(app.getHttpServer())
      .post('/billing/webhook')
      .set('stripe-signature', header)
      .set('content-type', 'application/json')
      .send(payload);
  }

  function attemptGeneration() {
    return request(app.getHttpServer())
      .post('/books')
      .set('Authorization', `Bearer ${token}`)
      .send({ prompt: 'a hedgehog who learns to swim', characterId, storyTypeId });
  }

  function readSubscription() {
    return request(app.getHttpServer())
      .get('/billing/subscription')
      .set('Authorization', `Bearer ${token}`);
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

    const user = await prisma.user.create({
      data: { email: 'payflow@e2e.test', googleId: 'payflow-e2e', role: 'USER' },
    });
    userId = user.id;
    token = new JwtService({ secret: process.env.JWT_SECRET }).sign({
      sub: user.id,
      email: user.email,
      role: 'USER',
    });

    const character = await prisma.character.create({
      data: {
        name: 'Pim',
        personality: 'curious',
        style: 'watercolor',
        appearance: 'a small hedgehog',
        userId,
      },
    });
    characterId = character.id;

    const storyType = await prisma.storyType.create({
      data: {
        key: `payflow-${Date.now()}`,
        title: 'Bedtime',
        description: 'A calm story',
        systemPromptHint: 'be calm',
      },
    });
    storyTypeId = storyType.id;

    // Deliberately has no character, so the stream route 404s inside the service
    // instead of starting real AI generation once the gate lets it through.
    const book = await prisma.book.create({
      data: { prompt: 'ungenerated draft', userId },
    });
    bookWithoutCharacterId = book.id;
    createdBookIds.push(book.id);
  });

  afterAll(async () => {
    await prisma.book.deleteMany({ where: { userId } });
    await prisma.character.deleteMany({ where: { userId } });
    await prisma.subscription.deleteMany({ where: { userId } });
    await prisma.storyType.deleteMany({ where: { id: storyTypeId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await app.close();
  });

  it('1. starts with no subscription and generation blocked', async () => {
    const sub = await readSubscription().expect(200);
    expect(sub.body).toEqual({});

    const blocked = await attemptGeneration().expect(402);
    expect(blocked.body).toMatchObject({ code: 'SUBSCRIPTION_REQUIRED' });
  });

  it('2. opens checkout built from the server-side price', async () => {
    stripeMock.checkout.sessions.create.mockResolvedValue({
      id: 'cs_test_payflow',
      url: 'https://checkout.stripe.com/c/pay/cs_test_payflow',
    });

    const res = await request(app.getHttpServer())
      .post('/billing/checkout')
      .set('Authorization', `Bearer ${token}`)
      .send({ priceId: 'price_attacker_controlled' })
      .expect(201);

    expect((res.body as { url: string }).url).toContain('checkout.stripe.com');

    const args = stripeMock.checkout.sessions.create.mock.calls[0][0];
    expect(args.mode).toBe('subscription');
    expect(args.line_items).toEqual([{ price: PRICE_ID, quantity: 1 }]);
    expect(args.client_reference_id).toBe(userId);
    // First purchase: no Stripe customer exists yet.
    expect(args.customer).toBeUndefined();
    expect(args.customer_email).toBe('payflow@e2e.test');
  });

  it('3. activates the subscription from the signed checkout webhook', async () => {
    stripeMock.subscriptions.retrieve.mockResolvedValue(subscriptionAt('active'));

    await deliverWebhook(
      checkoutSessionCompletedEvent(
        buildCheckoutSession({
          sessionId: 'cs_test_payflow',
          userId,
          customerId: CUSTOMER_ID,
          subscription: SUBSCRIPTION_ID,
        }),
      ),
    )
      .expect(200)
      .expect({ received: true });

    const row = await prisma.subscription.findUnique({ where: { userId } });
    expect(row).toMatchObject({
      status: 'active',
      stripeCustomerId: CUSTOMER_ID,
      stripeSubscriptionId: SUBSCRIPTION_ID,
      stripePriceId: PRICE_ID,
      currentPeriodEnd: new Date(PERIOD_END * 1000),
    });
  });

  it('4. reports the active subscription to the billing page', async () => {
    const res = await readSubscription().expect(200);
    expect(res.body).toMatchObject({
      status: 'active',
      stripePriceId: PRICE_ID,
    });
  });

  it('5. unblocks generation', async () => {
    const res = await attemptGeneration().expect(201);
    createdBookIds.push((res.body as { id: string }).id);
    expect((res.body as { status: string }).status).toBe('DRAFT');
  });

  it('6. lets the stream route past the gate (404 from the service, not 402)', async () => {
    await request(app.getHttpServer())
      .get(`/books/${bookWithoutCharacterId}/stream`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });

  it('7. stays at exactly one row when Stripe redelivers the same event', async () => {
    const before = await prisma.subscription.findUnique({ where: { userId } });

    stripeMock.subscriptions.retrieve.mockResolvedValue(subscriptionAt('active'));
    await deliverWebhook(
      checkoutSessionCompletedEvent(
        buildCheckoutSession({
          sessionId: 'cs_test_payflow',
          userId,
          customerId: CUSTOMER_ID,
          subscription: SUBSCRIPTION_ID,
        }),
      ),
    ).expect(200);

    const rows = await prisma.subscription.findMany({ where: { userId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].stripeSubscriptionId).toBe(before?.stripeSubscriptionId);
    expect(rows[0].currentPeriodEnd).toEqual(before?.currentPeriodEnd);
  });

  it('8. blocks generation again when payment falls past due', async () => {
    await deliverWebhook(
      subscriptionUpdatedEvent(subscriptionAt('past_due')),
    ).expect(200);

    const blocked = await attemptGeneration().expect(402);
    expect(blocked.body).toMatchObject({ code: 'SUBSCRIPTION_REQUIRED' });
  });

  it('9. keeps the row and the customer id when the subscription is cancelled', async () => {
    await deliverWebhook(
      subscriptionDeletedEvent(subscriptionAt('canceled')),
    ).expect(200);

    const rows = await prisma.subscription.findMany({ where: { userId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('canceled');
    // Dropping the row would strand the Customer Portal with no customer id.
    expect(rows[0].stripeCustomerId).toBe(CUSTOMER_ID);

    await attemptGeneration().expect(402);
  });

  it('10. leaves read access open to the lapsed subscriber (D-15)', async () => {
    await request(app.getHttpServer())
      .get('/books')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/characters')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/books/${bookWithoutCharacterId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it('11. reuses the existing Stripe customer when resubscribing', async () => {
    stripeMock.checkout.sessions.create.mockResolvedValue({
      id: 'cs_test_payflow_2',
      url: 'https://checkout.stripe.com/c/pay/cs_test_payflow_2',
    });

    await request(app.getHttpServer())
      .post('/billing/checkout')
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    const args = stripeMock.checkout.sessions.create.mock.calls.at(-1)![0];
    expect(args.customer).toBe(CUSTOMER_ID);
    expect(args.customer_email).toBeUndefined();
  });

  it('12. restores generation after resubscribing, via return-sync alone', async () => {
    stripeMock.checkout.sessions.retrieve.mockResolvedValue(
      buildCheckoutSession({
        sessionId: 'cs_test_payflow_2',
        userId,
        customerId: CUSTOMER_ID,
        subscription: subscriptionAt('active'),
      }),
    );

    const res = await request(app.getHttpServer())
      .get('/billing/subscription?session_id=cs_test_payflow_2')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(res.body).toMatchObject({ status: 'active' });

    const created = await attemptGeneration().expect(201);
    createdBookIds.push((created.body as { id: string }).id);
  });
});
