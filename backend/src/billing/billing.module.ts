import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { SubscriptionSyncService } from './subscription-sync.service';
import { stripeProvider } from './stripe.provider';

@Module({
  controllers: [BillingController],
  providers: [stripeProvider, BillingService, SubscriptionSyncService],
})
export class BillingModule {}
