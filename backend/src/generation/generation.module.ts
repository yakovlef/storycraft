import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { GenerationService } from './generation.service';
import { GenerationController } from './generation.controller';
import { GenerationProcessor } from './generation.processor';

@Module({
  imports: [BullModule.registerQueue({ name: 'generation' })],
  controllers: [GenerationController],
  providers: [GenerationService, GenerationProcessor],
})
export class GenerationModule {}
