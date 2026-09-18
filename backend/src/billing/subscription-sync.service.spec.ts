import { Test } from '@nestjs/testing';
import type Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionSyncService } from './subscription-sync.service';

const PERIOD_END = 1800000000;

function buildSubscription(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sub_123',
    object: 'subscription',
    customer: 'cus_123',
    status: 'active',
    metadata: { userId: 'user-1' },
    items: {
      data: [
        {
          id: 'si_123',
          current_period_end: PERIOD_END,
          price: { id: 'price_123' },
        },
      ],
    },
    ...overrides,
  } as unknown as Stripe.Subscription;
}

type UpsertArgs = {
  where: { userId: string };
  create: Record<string, unknown>;
  update: Record<string, unknown>;
};

describe('SubscriptionSyncService', () => {
  let service: SubscriptionSyncService;
  let prisma: {
    subscription: {
      upsert: jest.Mock<Promise<unknown>, [UpsertArgs]>;
      findFirst: jest.Mock<Promise<{ userId: string } | null>, [unknown]>;
    };
  };

  beforeEach(async () => {
    prisma = {
      subscription: {
        upsert: jest.fn(({ create }: UpsertArgs) => Promise.resolve(create)),
        findFirst: jest.fn(() => Promise.resolve(null)),
      },
    };

    const module = await Test.createTestingModule({
      providers: [
        SubscriptionSyncService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(SubscriptionSyncService);
  });

  it('reads currentPeriodEnd from items.data[0], not a top-level field', async () => {
    await service.upsertFromStripeSubscription(buildSubscription(), 'user-1');

    const args: UpsertArgs = prisma.subscription.upsert.mock.calls[0][0];
    expect(args.where).toEqual({ userId: 'user-1' });
    expect(args.create.currentPeriodEnd).toEqual(new Date(PERIOD_END * 1000));
    expect(args.update.currentPeriodEnd).toEqual(new Date(PERIOD_END * 1000));
    expect(args.create.stripeSubscriptionId).toBe('sub_123');
    expect(args.create.stripePriceId).toBe('price_123');
    expect(args.create.stripeCustomerId).toBe('cus_123');
    expect(args.create.status).toBe('active');
  });

  it('converges when called twice with the same subscription', async () => {
    await service.upsertFromStripeSubscription(buildSubscription(), 'user-1');
    await service.upsertFromStripeSubscription(buildSubscription(), 'user-1');

    const calls = prisma.subscription.upsert.mock.calls;
    expect(calls[1][0]).toEqual(calls[0][0]);
    expect(prisma.subscription.upsert).toHaveBeenCalledTimes(2);
  });

  it('throws instead of writing a null or NaN period end when items are empty', async () => {
    const empty = buildSubscription({ items: { data: [] } });

    await expect(
      service.upsertFromStripeSubscription(empty, 'user-1'),
    ).rejects.toThrow('has no items');
    expect(prisma.subscription.upsert).not.toHaveBeenCalled();
  });

  it('coerces an expanded customer object down to its id', async () => {
    const expanded = buildSubscription({
      customer: { id: 'cus_expanded', object: 'customer' },
    });

    await service.upsertFromStripeSubscription(expanded, 'user-1');

    const args: UpsertArgs = prisma.subscription.upsert.mock.calls[0][0];
    expect(args.create.stripeCustomerId).toBe('cus_expanded');
  });

  it('resolves the user id from metadata without touching the database', async () => {
    await expect(service.resolveUserId(buildSubscription())).resolves.toBe(
      'user-1',
    );
    expect(prisma.subscription.findFirst).not.toHaveBeenCalled();
  });

  it('falls back to a stripeCustomerId lookup when metadata is absent', async () => {
    prisma.subscription.findFirst.mockResolvedValue({ userId: 'user-2' });

    const noMetadata = buildSubscription({ metadata: {} });
    await expect(service.resolveUserId(noMetadata)).resolves.toBe('user-2');
    expect(prisma.subscription.findFirst).toHaveBeenCalledWith({
      where: { stripeCustomerId: 'cus_123' },
    });
  });

  it('returns null when neither metadata nor a stored customer matches', async () => {
    const noMetadata = buildSubscription({ metadata: {} });
    await expect(service.resolveUserId(noMetadata)).resolves.toBeNull();
  });
});
