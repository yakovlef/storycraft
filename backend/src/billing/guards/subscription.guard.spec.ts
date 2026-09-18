import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SubscriptionGuard } from './subscription.guard';

type ReqUser = { id?: string; role?: string } | undefined;

function contextFor(user: ReqUser): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('SubscriptionGuard', () => {
  let guard: SubscriptionGuard;
  let findUnique: jest.Mock<Promise<{ status: string } | null>, [unknown]>;

  beforeEach(() => {
    findUnique = jest.fn(() => Promise.resolve(null));
    guard = new SubscriptionGuard({
      subscription: { findUnique },
    } as unknown as PrismaService);
  });

  async function expect402(user: ReqUser) {
    await expect(guard.canActivate(contextFor(user))).rejects.toMatchObject({
      status: HttpStatus.PAYMENT_REQUIRED,
    });
    try {
      await guard.canActivate(contextFor(user));
    } catch (error) {
      const response = (error as HttpException).getResponse();
      expect(response).toMatchObject({ code: 'SUBSCRIPTION_REQUIRED' });
    }
  }

  it('lets an ADMIN through without reading the database', async () => {
    await expect(
      guard.canActivate(contextFor({ id: 'admin-1', role: 'ADMIN' })),
    ).resolves.toBe(true);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('allows a user whose subscription is active', async () => {
    findUnique.mockResolvedValue({ status: 'active' });

    await expect(
      guard.canActivate(contextFor({ id: 'user-1', role: 'USER' })),
    ).resolves.toBe(true);
    expect(findUnique).toHaveBeenCalledWith({ where: { userId: 'user-1' } });
  });

  it('refuses a user with no subscription row', async () => {
    await expect402({ id: 'user-1', role: 'USER' });
  });

  it.each(['canceled', 'past_due', 'incomplete', 'unpaid'])(
    'refuses a user whose subscription is %s',
    async (status) => {
      findUnique.mockResolvedValue({ status });
      await expect402({ id: 'user-1', role: 'USER' });
    },
  );

  it('throws instead of defaulting to allow when req.user is missing', async () => {
    await expect(
      guard.canActivate(contextFor(undefined)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('throws when req.user carries no id', async () => {
    await expect(
      guard.canActivate(contextFor({ role: 'USER' })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns the same decision twice and never writes', async () => {
    findUnique.mockResolvedValue({ status: 'active' });
    const ctx = contextFor({ id: 'user-1', role: 'USER' });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(findUnique).toHaveBeenCalledTimes(2);
  });
});
