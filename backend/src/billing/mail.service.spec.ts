import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { MailService, Receipt } from './mail.service';

const RECEIPT: Receipt = {
  amount: 500,
  currency: 'usd',
  invoiceUrl: 'https://invoice.stripe.com/x',
  paidAt: new Date('2026-09-18T12:00:00.000Z'),
};

function configWith(values: Record<string, string | undefined>): ConfigService {
  return {
    get: (key: string, fallback?: string) => values[key] ?? fallback,
  } as unknown as ConfigService;
}

describe('MailService', () => {
  afterEach(() => jest.restoreAllMocks());

  describe('with no credentials (D-24 fallback)', () => {
    it('logs the rendered email and constructs no client', async () => {
      const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
      const service = new MailService(configWith({}));

      await service.sendReceipt('payer@example.com', RECEIPT);

      expect(log).toHaveBeenCalledTimes(1);
      const line = log.mock.calls[0][0] as string;
      expect(line).toContain('payer@example.com');
      expect(line).toContain('5.00 USD');
      expect(line).toContain('https://invoice.stripe.com/x');
    });

    it('never writes the API key into the log line', async () => {
      const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
      const service = new MailService(configWith({}));

      await service.sendReceipt('payer@example.com', RECEIPT);

      expect(log.mock.calls[0][0] as string).not.toContain('re_');
    });
  });

  describe('with credentials', () => {
    function serviceWithStub(send: jest.Mock) {
      const service = new MailService(configWith({ RESEND_API_KEY: 're_test_key' }));
      (service as unknown as { resend: { emails: { send: jest.Mock } } }).resend = {
        emails: { send },
      };
      return service;
    }

    it('sends exactly once with from, to, subject and html', async () => {
      const send = jest.fn(() => Promise.resolve({ error: null }));

      await serviceWithStub(send).sendReceipt('payer@example.com', RECEIPT);

      expect(send).toHaveBeenCalledTimes(1);
      const args = send.mock.calls[0][0] as Record<string, string>;
      expect(args.to).toBe('payer@example.com');
      expect(args.from).toBe('onboarding@resend.dev');
      expect(args.subject).toContain('5.00 USD');
      expect(args.html).toContain('StoryCraft Plan');
    });

    it('honours a configured sender', async () => {
      const send = jest.fn(() => Promise.resolve({ error: null }));
      const service = new MailService(
        configWith({ RESEND_API_KEY: 're_test_key', RESEND_FROM: 'hi@storycraft.app' }),
      );
      (service as unknown as { resend: { emails: { send: jest.Mock } } }).resend = {
        emails: { send },
      };

      await service.sendReceipt('payer@example.com', RECEIPT);

      expect((send.mock.calls[0][0] as Record<string, string>).from).toBe(
        'hi@storycraft.app',
      );
    });

    it('never rejects when the provider fails', async () => {
      jest.spyOn(Logger.prototype, 'error').mockImplementation();
      const send = jest.fn(() => Promise.reject(new Error('resend down')));

      await expect(
        serviceWithStub(send).sendReceipt('payer@example.com', RECEIPT),
      ).resolves.toBeUndefined();
    });

    it('omits the invoice link when there is none', async () => {
      const send = jest.fn(() => Promise.resolve({ error: null }));

      await serviceWithStub(send).sendReceipt('payer@example.com', {
        ...RECEIPT,
        invoiceUrl: null,
      });

      expect((send.mock.calls[0][0] as Record<string, string>).html).not.toContain(
        '<a href',
      );
    });
  });
});
