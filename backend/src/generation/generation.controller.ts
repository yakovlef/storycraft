import { Controller, Post, Get, Param, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GenerationService } from './generation.service';

@Controller('books')
@UseGuards(JwtAuthGuard)
export class GenerationController {
  constructor(private generationService: GenerationService) {}

  @Post(':id/generate')
  startGeneration(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.generationService.startGeneration(id, user.id);
  }

  @Get('jobs/:jobId')
  getJobStatus(@Param('jobId') jobId: string) {
    return this.generationService.getJobStatus(jobId);
  }
}
