import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StoryTypesService } from './story-types.service';

@Controller('story-types')
@UseGuards(JwtAuthGuard)
export class StoryTypesController {
  constructor(private storyTypesService: StoryTypesService) {}

  @Get()
  findAll() {
    return this.storyTypesService.findAll();
  }
}
