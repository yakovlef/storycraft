import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BooksService } from './books.service';
import type { CreateBookDto } from './books.service';
import { SubscriptionGuard } from '../billing/guards/subscription.guard';

@Controller('books')
@UseGuards(JwtAuthGuard)
export class BooksController {
  constructor(private booksService: BooksService) {}

  @Get()
  findAll(@Req() req: Request) {
    const user = req.user as { id: string };
    return this.booksService.findAll(user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.booksService.findOne(id, user.id);
  }

  @Post()
  @UseGuards(SubscriptionGuard)
  create(@Req() req: Request, @Body() body: CreateBookDto) {
    const user = req.user as { id: string };
    return this.booksService.create(user.id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.booksService.delete(id, user.id);
  }
}
