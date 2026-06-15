import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { GenerationService } from './generation.service';
import { GenerationController } from './generation.controller';
import { IllustrationProcessor } from './illustration.processor';
import { RedisPubSubService } from './redis-pubsub.service';

@Module({
  imports: [BullModule.registerQueue({ name: 'illustrations' })],
  controllers: [GenerationController],
  providers: [GenerationService, IllustrationProcessor, RedisPubSubService],
})
export class GenerationModule {}
