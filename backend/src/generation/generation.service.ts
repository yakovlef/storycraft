import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { RedisPubSubService } from './redis-pubsub.service';
import { illustrationChannel } from './channels';
import { IllustrationJobData } from './illustration.processor';

@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private pubsub: RedisPubSubService,
    @InjectQueue('illustrations') private illustrationsQueue: Queue<IllustrationJobData>,
  ) {}

  async streamBook(bookId: string, userId: string, res: Response) {
    const bookRecord = await this.prisma.book.findFirst({
      where: { id: bookId, userId },
      include: { character: true, storyType: true },
    });

    if (!bookRecord) throw new NotFoundException('Book not found');
    const { character, storyType } = bookRecord;
    if (!character || !storyType) {
      throw new NotFoundException('Book is missing character or story type');
    }
    if (bookRecord.status !== 'DRAFT') {
      throw new ConflictException(`Book status is ${bookRecord.status}, not DRAFT`);
    }
    const book = { ...bookRecord, character, storyType };

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const send = (event: string, data: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    const unsubscribe = this.pubsub.subscribe(illustrationChannel(bookId), (payload) => {
      const event = (payload as { type: string }).type;
      send(event, payload);
    });

    let clientClosed = false;
    res.on('close', () => {
      clientClosed = true;
      unsubscribe();
    });

    try {
      await this.prisma.book.update({
        where: { id: bookId },
        data: { status: 'GENERATING' },
      });

      const systemMessage = this.buildSystemMessage(book);
      const userMessage = book.prompt;

      let buffer = '';
      let pageNumber = 0;

      const flushParagraph = async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        pageNumber += 1;
        const page = await this.prisma.bookPage.create({
          data: { bookId, pageNumber, text: trimmed },
        });
        send('paragraph', { pageNumber, text: trimmed });
        send('illustration_start', { pageNumber });
        await this.illustrationsQueue.add('illustrate', {
          bookId,
          bookPageId: page.id,
          pageNumber,
          prompt: [
            `Children's book illustration. Scene: ${trimmed}`,
            `The main character must look identical to the reference image (${book.character.name}).`,
            `Style: ${book.character.style}. No text on image.`,
          ].join(' '),
          style: book.character.style,
          portraitKey: book.character.portraitUrl ?? undefined,
        });
      };

      for await (const chunk of this.ai.streamText(systemMessage, userMessage)) {
        if (clientClosed) break;
        buffer += chunk;

        let splitIndex = buffer.indexOf('\n\n');
        while (splitIndex !== -1) {
          const paragraph = buffer.slice(0, splitIndex);
          buffer = buffer.slice(splitIndex + 2);
          await flushParagraph(paragraph);
          splitIndex = buffer.indexOf('\n\n');
        }
      }

      if (!clientClosed && buffer.trim()) {
        await flushParagraph(buffer);
      }

      await this.prisma.book.update({
        where: { id: bookId },
        data: { status: 'READY' },
      });

      if (!clientClosed) {
        send('done', { pageNumber });
      }
    } catch (error) {
      this.logger.error(`Generation failed for book ${bookId}`, error);
      await this.prisma.book.update({
        where: { id: bookId },
        data: { status: 'FAILED' },
      });
      if (!clientClosed) send('error', { message: 'generation_failed' });
    } finally {
      unsubscribe();
      if (!clientClosed) res.end();
    }
  }

  private buildSystemMessage(book: {
    language: string;
    ageRange: string;
    writingStyle: string;
    lengthParagraphs: number;
    character: { name: string; appearance: string; personality: string; catchphrase: string | null };
    storyType: { systemPromptHint: string };
  }) {
    return [
      `Ты — детский писатель. Пиши на языке: ${book.language}.`,
      `Возрастная группа читателя: ${book.ageRange}.`,
      `Стиль письма: ${book.writingStyle}.`,
      book.storyType.systemPromptHint,
      '',
      'Главный герой:',
      `- Имя: ${book.character.name}`,
      `- Внешность: ${book.character.appearance}`,
      `- Характер: ${book.character.personality}`,
      book.character.catchphrase ? `- Фирменная фраза: ${book.character.catchphrase}` : '',
      '',
      `Напиши ровно ${book.lengthParagraphs} параграфов.`,
      'Каждый параграф отделяй пустой строкой (двойным переносом).',
      'Не добавляй заголовков, нумерации или мета-текста — только саму историю.',
    ]
      .filter(Boolean)
      .join('\n');
  }
}
