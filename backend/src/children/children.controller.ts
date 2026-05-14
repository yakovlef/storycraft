import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChildrenService } from './children.service';

@Controller('children')
@UseGuards(JwtAuthGuard)
export class ChildrenController {
  constructor(private childrenService: ChildrenService) {}

  @Get()
  findAll(@Req() req: Request) {
    const user = req.user as { id: string };
    return this.childrenService.findAll(user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.childrenService.findOne(id, user.id);
  }

  @Post()
  create(
    @Req() req: Request,
    @Body() body: { name: string; age?: number; gender?: string; interests?: string[] },
  ) {
    const user = req.user as { id: string };
    return this.childrenService.create(user.id, body);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body: { name?: string; age?: number; gender?: string; interests?: string[] },
  ) {
    const user = req.user as { id: string };
    return this.childrenService.update(id, user.id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.childrenService.delete(id, user.id);
  }
}
