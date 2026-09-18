import { Test } from '@nestjs/testing';
import type Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentsService } from './payments.service';
import { STRIPE_CLIENT } from './stripe.provider';
import { SubscriptionSyncService } from './subscription-sync.service';

type PaymentCreateArgs = { data: Record<string, unknown> };

const PAID_AT = 1790000000;

function invoice(overrides: Record<string, unknown> = {}) {
  return {
    id: 'in_123',
    customer: 'cus_123',
    currency: 'usd',
    amount_paid: 500,
    amount_due: 500,
    hosted_invoice_url: 'https://invoice.stripe.com/x',
    status_transitions: { paid_at: PAID_AT },
    parent: {
      type: 'subscription_details',
      subscription_details: { subscription: 'sub_123' },
    },
    ...overrides,
  } as unknown as Stripe.Invoice;
}

describe('PaymentsService', () => {
  let service: PaymentsService;
  let prisma: {
    subscription: { findFirst: jest.Mock<Promise<{ userId: string } | null>, [unknown]> };
    payment: {
      create: jest.Mock<Promise<unknown>, [PaymentCreateArgs]>;
      findMany: jest.Mock<Promise<unknown[]>, [unknown]>;
    };
  };
  let stripe: { subscriptions: { retrieve: jest.Mock } };
  let sync: { upsertFromStripeSubscription: jest.Mock };

  beforeEach(async () => {
    prisma = {
      subscription: { findFirst: jest.fn(() => Promise.resolve({ userId: 'user-1' })) },
      payment: {
        create: jest.fn(() => Promise.resolve({})),
        findMany: jest.fn(() => Promise.resolve([])),
      },
    };
    stripe = { subscriptions: { retrieve: jest.fn() } };
    sync = { upsertFromStripeSubscription: jest.fn(() => Promise.resolve()) };

    const module = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: PrismaService, useValue: prisma },
        { provide: STRIPE_CLIENT, useValue: stripe },
        { provide: SubscriptionSyncService, useValue: sync },
      ],
    }).compile();

    service = module.get(PaymentsService);
  });

  it('writes a paid row using amount_paid and a real paidAt', async () => {
    await service.recordPayment(invoice(), 'paid');

    const { data } = prisma.payment.create.mock.calls[0][0];
    expect(data).toMatchObject({
      userId: 'user-1',
      stripeInvoiceId: 'in_123',
      amount: 500,
      currency: 'usd',
      status: 'paid',
      invoiceUrl: 'https://invoice.stripe.com/x',
    });
    expect(data.paidAt).toEqual(new Date(PAID_AT * 1000));
  });

  it('writes a failed row using amount_due and a null paidAt', async () => {
    await service.recordPayment(invoice({ amount_due: 700 }), 'failed');

    const { data } = prisma.payment.create.mock.calls[0][0];
    expect(data).toMatchObject({ amount: 700, status: 'failed' });
    expect(data.paidAt).toBeNull();
  });

  it('swallows a duplicate delivery via the P2002 unique constraint', async () => {
    prisma.payment.create.mockRejectedValue(
      Object.assign(new Error('dup'), { code: 'P2002' }),
    );

    await expect(service.recordPayment(invoice(), 'paid')).resolves.toBeUndefined();
  });

  it('rethrows any error that is not a duplicate', async () => {
    prisma.payment.create.mockRejectedValue(
      Object.assign(new Error('db down'), { code: 'P1001' }),
    );

    await expect(service.recordPayment(invoice(), 'paid')).rejects.toThrow('db down');
  });

  it('resolves an early invoice through subscription metadata and upserts first', async () => {
    prisma.subscription.findFirst.mockResolvedValue(null);
    stripe.subscriptions.retrieve.mockResolvedValue({
      id: 'sub_123',
      metadata: { userId: 'user-9' },
    });

    await service.recordPayment(invoice(), 'paid');

    expect(sync.upsertFromStripeSubscription).toHaveBeenCalled();
    expect(prisma.payment.create.mock.calls[0][0].data.userId).toBe('user-9');
  });

  it('skips an unattributable invoice without throwing', async () => {
    prisma.subscription.findFirst.mockResolvedValue(null);

    await expect(
      service.recordPayment(invoice({ parent: null }), 'paid'),
    ).resolves.toBeUndefined();
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('ignores a deprecated parent shape instead of dereferencing it', async () => {
    prisma.subscription.findFirst.mockResolvedValue(null);

    await service.recordPayment(invoice({ parent: { type: 'quote_details' } }), 'paid');

    expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled();
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('orders history newest first with an id tiebreak', async () => {
    await service.findAllForUser('user-1');

    expect(prisma.payment.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  });
});
