import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { S3Service } from '../s3/s3.service';

export interface GenerationJobData {
  bookId: string;
}

@Processor('generation')
export class GenerationProcessor extends WorkerHost {
  private readonly logger = new Logger(GenerationProcessor.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private s3: S3Service,
  ) {
    super();
  }

  async process(job: Job<GenerationJobData>) {
    const { bookId } = job.data;

    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      include: {
        template: { include: { pages: { orderBy: { pageNumber: 'asc' } } } },
        pages: { orderBy: { pageNumber: 'asc' } },
      },
    });

    if (!book) {
      this.logger.error(`Book ${bookId} not found`);
      return;
    }

    await this.prisma.book.update({
      where: { id: bookId },
      data: { status: 'GENERATING' },
    });

    try {
      const totalPages = book.pages.length;

      for (let i = 0; i < totalPages; i++) {
        const bookPage = book.pages[i];
        const templatePage = book.template.pages.find(
          (tp) => tp.pageNumber === bookPage.pageNumber,
        );

        if (!templatePage) continue;

        const text = await this.ai.generateText(
          templatePage.textPrompt,
          book.childName,
          book.style ?? undefined,
        );

        await this.prisma.bookPage.update({
          where: { id: bookPage.id },
          data: { text },
        });

        if (templatePage.imagePrompt) {
          const imageBuffer = await this.ai.generateImage(
            templatePage.imagePrompt,
            book.childName,
            book.style ?? undefined,
          );
          const s3Key = await this.s3.upload(imageBuffer, 'image/png', 'illustrations');

          const illustration = await this.prisma.illustration.create({
            data: {
              imageUrl: s3Key,
              prompt: templatePage.imagePrompt,
              model: 'dall-e-3',
              style: book.style,
              tags: [],
            },
          });

          await this.prisma.bookIllustration.create({
            data: {
              bookId,
              illustrationId: illustration.id,
              bookPageId: bookPage.id,
            },
          });
        }

        await job.updateProgress(Math.round(((i + 1) / totalPages) * 100));
      }

      await this.prisma.book.update({
        where: { id: bookId },
        data: { status: 'READY' },
      });
    } catch (error) {
      this.logger.error(`Generation failed for book ${bookId}`, error);
      await this.prisma.book.update({
        where: { id: bookId },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }
}
