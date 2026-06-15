import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StoryTypesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.storyType.findMany({
      orderBy: { title: 'asc' },
    });
  }

  findOne(id: string) {
    return this.prisma.storyType.findUnique({ where: { id } });
  }
}
