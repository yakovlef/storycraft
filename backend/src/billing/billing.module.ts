import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { SubscriptionSyncService } from './subscription-sync.service';
import { stripeProvider } from './stripe.provider';
import { PaymentsService } from './payments.service';
import { MailService } from './mail.service';

@Module({
  controllers: [BillingController],
  providers: [
    stripeProvider,
    BillingService,
    SubscriptionSyncService,
    PaymentsService,
    MailService,
  ],
})
export class BillingModule {}
