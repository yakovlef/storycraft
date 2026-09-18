import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Gates the two endpoints that spend OpenRouter tokens. Deliberately not
 * metadata-configurable: the gate is hard-wired to named handlers via UseGuards,
 * so there is no second, silently-bypassable way to configure it.
 *
 * The guard performs no writes at all — no cache, no counter, no timestamp —
 * which is what makes repeated evaluation of the same state return the same
 * answer and lets concurrent requests run without coordination.
 */
@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      user?: { id?: string; role?: string };
    }>();
    const user = request.user;

    // The role claim is already signed into the JWT, so the bypass needs no new
    // entity and no environment flag a deploy could forget to set.
    if (user?.role === 'ADMIN') {
      return true;
    }

    // Failing open on missing identity would be a total bypass.
    if (!user?.id) {
      throw new UnauthorizedException();
    }

    const subscription = await this.prisma.subscription.findUnique({
      where: { userId: user.id },
    });

    // Status alone decides. Comparing a period end against the clock would make
    // the outcome depend on which side of an instant the request landed.
    if (subscription?.status === 'active') {
      return true;
    }

    throw new HttpException(
      {
        code: 'SUBSCRIPTION_REQUIRED',
        message: 'An active subscription is required.',
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
