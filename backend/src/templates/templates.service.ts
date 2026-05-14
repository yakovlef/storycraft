import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';

@Injectable()
export class TemplatesService {
  constructor(
    private prisma: PrismaService,
    private s3: S3Service,
  ) {}

  findAll() {
    return this.prisma.template.findMany({
      where: { isPublished: true },
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });
  }

  findAllAdmin() {
    return this.prisma.template.findMany({
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });
  }

  findOne(id: string) {
    return this.prisma.template.findUnique({
      where: { id },
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });
  }

  create(data: {
    title: string;
    description?: string;
    style?: string;
    pageCount?: number;
  }) {
    return this.prisma.template.create({ data });
  }

  update(
    id: string,
    data: {
      title?: string;
      description?: string;
      style?: string;
      pageCount?: number;
      isPublished?: boolean;
    },
  ) {
    return this.prisma.template.update({ where: { id }, data });
  }

  delete(id: string) {
    return this.prisma.template.delete({ where: { id } });
  }

  async uploadCover(id: string, file: Buffer, mimetype: string) {
    const key = await this.s3.upload(file, mimetype, 'covers');
    return this.prisma.template.update({
      where: { id },
      data: { coverImage: key },
    });
  }

  addPage(
    templateId: string,
    data: {
      pageNumber: number;
      textPrompt: string;
      imagePrompt?: string;
      layout?: string;
    },
  ) {
    return this.prisma.templatePage.create({
      data: { ...data, templateId },
    });
  }

  updatePage(
    pageId: string,
    data: {
      textPrompt?: string;
      imagePrompt?: string;
      layout?: string;
    },
  ) {
    return this.prisma.templatePage.update({
      where: { id: pageId },
      data,
    });
  }

  deletePage(pageId: string) {
    return this.prisma.templatePage.delete({ where: { id: pageId } });
  }
}
