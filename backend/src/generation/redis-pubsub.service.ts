import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisPubSubService implements OnModuleDestroy {
  private publisher: Redis;

  constructor(private config: ConfigService) {
    this.publisher = this.createClient();
  }

  private createClient() {
    return new Redis({
      host: this.config.get('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      maxRetriesPerRequest: null,
    });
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
    void subscriber.subscribe(channel);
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
