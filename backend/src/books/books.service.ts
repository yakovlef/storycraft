import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BooksService {
  constructor(private prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.book.findMany({
      where: { userId },
      include: { template: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: string, userId: string) {
    return this.prisma.book.findFirst({
      where: { id, userId },
      include: {
        template: true,
        pages: {
          orderBy: { pageNumber: 'asc' },
          include: {
            bookIllustrations: { include: { illustration: true } },
          },
        },
      },
    });
  }

  async create(
    userId: string,
    data: { templateId: string; childName: string; style?: string },
  ) {
    const template = await this.prisma.template.findUnique({
      where: { id: data.templateId },
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });

    if (!template || !template.isPublished) {
      throw new NotFoundException('Template not found');
    }

    return this.prisma.book.create({
      data: {
        userId,
        templateId: data.templateId,
        childName: data.childName,
        style: data.style ?? template.style,
        pages: {
          create: template.pages.map((p) => ({
            pageNumber: p.pageNumber,
          })),
        },
      },
      include: { pages: true },
    });
  }

  delete(id: string, userId: string) {
    return this.prisma.book.deleteMany({ where: { id, userId } });
  }
}
