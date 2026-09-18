import {
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Logger,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BillingService } from './billing.service';
import { PaymentsService } from './payments.service';

/**
 * JwtAuthGuard is applied PER ROUTE here, unlike every other controller in this
 * codebase which guards at the class level. Stripe sends no bearer token, so
 * `webhook` must stay unguarded — do not "fix" this back to a class-level guard.
 */
@Controller('billing')
export class BillingController {
  private readonly logger = new Logger(BillingController.name);

  constructor(
    private billingService: BillingService,
    private paymentsService: PaymentsService,
  ) {}

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  createCheckout(@Req() req: Request) {
    const user = req.user as { id: string; email: string };
    return this.billingService.createCheckoutSession(user.id, user.email);
  }

  @Post('portal')
  @UseGuards(JwtAuthGuard)
  createPortal(@Req() req: Request) {
    const user = req.user as { id: string };
    return this.billingService.createPortalSession(user.id);
  }

  @Get('payments')
  @UseGuards(JwtAuthGuard)
  getPayments(@Req() req: Request) {
    const user = req.user as { id: string };
    return this.paymentsService.findAllForUser(user.id);
  }

  @Post('webhook')
  @HttpCode(200)
  handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.billingService.handleWebhook(req.rawBody, signature);
  }

  @Get('subscription')
  @UseGuards(JwtAuthGuard)
  async getSubscription(
    @Req() req: Request,
    @Query('session_id') sessionId?: string,
  ) {
    const user = req.user as { id: string };

    if (sessionId) {
      try {
        await this.billingService.syncFromCheckoutSession(sessionId, user.id);
      } catch (error) {
        if (error instanceof ForbiddenException) {
          throw error;
        }
        // The webhook stays the source of truth, so a failed read-through degrades
        // to "show what we have" rather than failing the page.
        this.logger.warn(
          `Checkout return-sync failed for session ${sessionId}`,
        );
      }
    }

    return this.billingService.getSubscription(user.id);
  }
}
