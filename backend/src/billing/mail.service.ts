import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

export type Receipt = {
  amount: number;
  currency: string;
  invoiceUrl: string | null;
  paidAt: Date;
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;
  private readonly from: string;

  constructor(private config: ConfigService) {
    // D-24: deliberately config.get, not getOrThrow as elsewhere in this codebase.
    // The mail credential is optional so the billing flow stays testable without it.
    const key = this.config.get<string>('RESEND_API_KEY');
    this.resend = key ? new Resend(key) : null;
    // Resend's always-available test sender, so a fresh account with no verified
    // domain still works.
    this.from = this.config.get<string>('RESEND_FROM', 'onboarding@resend.dev');
  }

  async sendReceipt(to: string, receipt: Receipt) {
    const amount = (receipt.amount / 100).toFixed(2);
    const currency = receipt.currency.toUpperCase();
    const subject = `Your StoryCraft receipt — ${amount} ${currency}`;
    const html = [
      '<div style="font-family:sans-serif;line-height:1.5">',
      '<h2 style="margin:0 0 12px">Thank you for your payment</h2>',
      `<p style="margin:0 0 8px">StoryCraft Plan — <strong>${amount} ${currency}</strong></p>`,
      `<p style="margin:0 0 8px">Paid on ${receipt.paidAt.toISOString().slice(0, 10)}</p>`,
      receipt.invoiceUrl
        ? `<p style="margin:0"><a href="${receipt.invoiceUrl}">View your invoice</a></p>`
        : '',
      '</div>',
    ].join('');

    if (!this.resend) {
      // D-25: Stripe sends no customer email from a sandbox, so this log line is the
      // only observable evidence the receipt path ran. It deliberately contains the
      // recipient and body — accepted server-side output. The API key never is.
      this.logger.log(`[receipt fallback] to=${to} subject=${subject} body=${html}`);
      return;
    }

    try {
      await this.resend.emails.send({ from: this.from, to, subject, html });
    } catch (error) {
      this.logger.error(
        `Receipt send failed for ${to}`,
        (error as Error).message,
      );
    }
  }
}
