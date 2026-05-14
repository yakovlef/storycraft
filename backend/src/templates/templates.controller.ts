import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/guards/roles.guard';
import { TemplatesService } from './templates.service';

@Controller('templates')
export class TemplatesController {
  constructor(private templatesService: TemplatesService) {}

  @Get()
  findAll() {
    return this.templatesService.findAll();
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  findAllAdmin() {
    return this.templatesService.findAllAdmin();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.templatesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  create(
    @Body()
    body: {
      title: string;
      description?: string;
      style?: string;
      pageCount?: number;
    },
  ) {
    return this.templatesService.create(body);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  update(
    @Param('id') id: string,
    @Body()
    body: {
      title?: string;
      description?: string;
      style?: string;
      pageCount?: number;
      isPublished?: boolean;
    },
  ) {
    return this.templatesService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  delete(@Param('id') id: string) {
    return this.templatesService.delete(id);
  }

  @Post(':id/cover')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file'))
  uploadCover(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.templatesService.uploadCover(id, file.buffer, file.mimetype);
  }

  @Post(':id/pages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  addPage(
    @Param('id') templateId: string,
    @Body()
    body: {
      pageNumber: number;
      textPrompt: string;
      imagePrompt?: string;
      layout?: string;
    },
  ) {
    return this.templatesService.addPage(templateId, body);
  }

  @Patch('pages/:pageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  updatePage(
    @Param('pageId') pageId: string,
    @Body()
    body: {
      textPrompt?: string;
      imagePrompt?: string;
      layout?: string;
    },
  ) {
    return this.templatesService.updatePage(pageId, body);
  }

  @Delete('pages/:pageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  deletePage(@Param('pageId') pageId: string) {
    return this.templatesService.deletePage(pageId);
  }
}
