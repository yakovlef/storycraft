import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisPubSubService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisPubSubService.name);
  private publisher: Redis;

  constructor(private config: ConfigService) {
    this.publisher = this.createClient();
  }

  private createClient() {
    const client = new Redis({
      host: this.config.get('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      maxRetriesPerRequest: null,
    });
    client.on('error', (err) => this.logger.error('Redis connection error', err));
    return client;
  }

  async publish(channel: string, payload: unknown) {
    await this.publisher.publish(channel, JSON.stringify(payload));
  }

  /**
   * Returns a dedicated subscriber and an unsubscribe function.
   * ioredis requires a separate connection for SUBSCRIBE.
   */
  subscribe(channel: string, handler: (payload: unknown) => void) {
    const subscriber = this.createClient();
    subscriber.subscribe(channel).catch((err) => {
      this.logger.error(`Redis subscribe failed for ${channel}`, err);
    });
    subscriber.on('message', (_ch, message) => {
      try {
        handler(JSON.parse(message));
      } catch {
        handler(message);
      }
    });
    return () => {
      subscriber.disconnect();
    };
  }

  onModuleDestroy() {
    this.publisher.disconnect();
  }
}
