import { Module } from '@nestjs/common';
import { StoryTypesService } from './story-types.service';
import { StoryTypesController } from './story-types.controller';

@Module({
  controllers: [StoryTypesController],
  providers: [StoryTypesService],
  exports: [StoryTypesService],
})
export class StoryTypesModule {}
