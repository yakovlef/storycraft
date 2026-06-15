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
import { CharactersService } from './characters.service';
import type {
  CreateCharacterDto,
  UpdateCharacterDto,
} from './characters.service';

@Controller('characters')
@UseGuards(JwtAuthGuard)
export class CharactersController {
  constructor(private charactersService: CharactersService) {}

  @Get()
  findAll(@Req() req: Request) {
    const user = req.user as { id: string };
    return this.charactersService.findAll(user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.charactersService.findOne(id, user.id);
  }

  @Post()
  create(@Req() req: Request, @Body() body: CreateCharacterDto) {
    const user = req.user as { id: string };
    return this.charactersService.create(user.id, body);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body: UpdateCharacterDto,
  ) {
    const user = req.user as { id: string };
    return this.charactersService.update(id, user.id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.charactersService.delete(id, user.id);
  }
}
