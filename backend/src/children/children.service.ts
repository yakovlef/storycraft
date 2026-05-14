import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChildrenService {
  constructor(private prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.child.findMany({ where: { userId } });
  }

  findOne(id: string, userId: string) {
    return this.prisma.child.findFirst({ where: { id, userId } });
  }

  create(
    userId: string,
    data: { name: string; age?: number; gender?: string; interests?: string[] },
  ) {
    return this.prisma.child.create({
      data: { ...data, userId },
    });
  }

  update(
    id: string,
    userId: string,
    data: { name?: string; age?: number; gender?: string; interests?: string[] },
  ) {
    return this.prisma.child.updateMany({
      where: { id, userId },
      data,
    });
  }

  delete(id: string, userId: string) {
    return this.prisma.child.deleteMany({ where: { id, userId } });
  }
}
