import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { AiService } from '../ai/ai.service';
import type { Character } from '@prisma/client';

export interface CreateCharacterDto {
  name: string;
  personality: string;
  catchphrase?: string;
  style: string;
  appearance: string;
}

export interface UpdateCharacterDto {
  name?: string;
  personality?: string;
  catchphrase?: string;
  style?: string;
  appearance?: string;
}

@Injectable()
export class CharactersService {
  constructor(
    private prisma: PrismaService,
    private s3: S3Service,
    private ai: AiService,
  ) {}

  async findAll(userId: string) {
    const characters = await this.prisma.character.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return Promise.all(characters.map((c) => this.withPortraitUrl(c)));
  }

  async findOne(id: string, userId: string) {
    const character = await this.prisma.character.findFirst({
      where: { id, userId },
    });
    if (!character) throw new NotFoundException('Character not found');
    return this.withPortraitUrl(character);
  }

  async create(userId: string, data: CreateCharacterDto) {
    const portraitPrompt = [
      `Children's book character portrait of ${data.name}.`,
      `Appearance: ${data.appearance}.`,
      `Style: ${data.style}.`,
      'Square composition, full character visible, plain neutral background, no text.',
    ].join(' ');
    const imageBuffer = await this.ai.generateImage(portraitPrompt);
    const portraitUrl = await this.s3.upload(imageBuffer, 'image/png', 'portraits');

    const character = await this.prisma.character.create({
      data: { ...data, userId, portraitUrl },
    });
    return this.withPortraitUrl(character);
  }

  async update(id: string, userId: string, data: UpdateCharacterDto) {
    const existing = await this.prisma.character.findFirst({
      where: { id, userId },
    });
    if (!existing) throw new NotFoundException('Character not found');

    const character = await this.prisma.character.update({
      where: { id },
      data,
    });
    return this.withPortraitUrl(character);
  }

  async delete(id: string, userId: string) {
    const character = await this.prisma.character.findFirst({
      where: { id, userId },
    });
    if (!character) throw new NotFoundException('Character not found');

    if (character.portraitUrl) {
      await this.s3.delete(character.portraitUrl);
    }
    await this.prisma.character.delete({ where: { id } });
    return { id };
  }

  private async withPortraitUrl(character: Character) {
    return {
      ...character,
      portraitUrl: character.portraitUrl
        ? await this.s3.getSignedUrl(character.portraitUrl)
        : null,
    };
  }
}
