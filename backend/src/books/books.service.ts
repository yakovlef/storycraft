import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';

export interface CreateBookDto {
  prompt: string;
  characterId: string;
  storyTypeId: string;
  language?: string;
  ageRange?: string;
  writingStyle?: string;
  lengthParagraphs?: number;
}

@Injectable()
export class BooksService {
  constructor(
    private prisma: PrismaService,
    private s3: S3Service,
  ) {}

  findAll(userId: string) {
    return this.prisma.book.findMany({
      where: { userId },
      include: { character: true, storyType: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const book = await this.prisma.book.findFirst({
      where: { id, userId },
      include: {
        character: true,
        storyType: true,
        pages: {
          orderBy: { pageNumber: 'asc' },
          include: {
            bookIllustrations: { include: { illustration: true } },
          },
        },
      },
    });
    if (!book) throw new NotFoundException('Book not found');

    const character = book.character
      ? {
          ...book.character,
          portraitUrl: book.character.portraitUrl
            ? await this.s3.getSignedUrl(book.character.portraitUrl)
            : null,
        }
      : null;

    const pages = await Promise.all(
      book.pages.map(async (page) => ({
        ...page,
        bookIllustrations: await Promise.all(
          page.bookIllustrations.map(async (bi) => ({
            ...bi,
            illustration: {
              ...bi.illustration,
              imageUrl: await this.s3.getSignedUrl(bi.illustration.imageUrl),
            },
          })),
        ),
      })),
    );

    return { ...book, character, pages };
  }

  async create(userId: string, data: CreateBookDto) {
    if (!data.prompt?.trim()) {
      throw new BadRequestException('prompt is required');
    }

    const [character, storyType] = await Promise.all([
      this.prisma.character.findFirst({
        where: { id: data.characterId, userId },
      }),
      this.prisma.storyType.findUnique({ where: { id: data.storyTypeId } }),
    ]);

    if (!character) throw new NotFoundException('Character not found');
    if (!storyType) throw new NotFoundException('Story type not found');

    return this.prisma.book.create({
      data: {
        userId,
        characterId: character.id,
        storyTypeId: storyType.id,
        prompt: data.prompt,
        language: data.language ?? 'ru',
        ageRange: data.ageRange ?? '4-6',
        writingStyle: data.writingStyle ?? 'imaginative',
        lengthParagraphs: data.lengthParagraphs ?? 10,
      },
    });
  }

  async delete(id: string, userId: string) {
    const result = await this.prisma.book.deleteMany({
      where: { id, userId },
    });
    if (result.count === 0) throw new NotFoundException('Book not found');
    return { id };
  }
}
