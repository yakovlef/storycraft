import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { S3Service } from '../s3/s3.service';
import { RedisPubSubService } from './redis-pubsub.service';
import { illustrationChannel } from './channels';

export interface IllustrationJobData {
  bookId: string;
  bookPageId: string;
  pageNumber: number;
  sceneText: string;
  characterName: string;
  style: string;
  portraitKey?: string;
}

@Processor('illustrations')
export class IllustrationProcessor extends WorkerHost {
  private readonly logger = new Logger(IllustrationProcessor.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private s3: S3Service,
    private pubsub: RedisPubSubService,
  ) {
    super();
  }

  async process(job: Job<IllustrationJobData>) {
    const { bookId, bookPageId, pageNumber, sceneText, characterName, style, portraitKey } =
      job.data;

    try {
      const referenceImage = portraitKey
        ? await this.s3.download(portraitKey)
        : undefined;

      let scene = sceneText;
      try {
        const described = await this.ai.describeScene(sceneText);
        if (described) scene = described;
      } catch {
        this.logger.warn(`Scene description failed for page ${pageNumber}, using raw text`);
      }

      const prompt = [
        `Children's book illustration. Scene: ${scene}`,
        `The main character must look identical to the reference image (${characterName}).`,
        `Style: ${style}.`,
        'IMPORTANT: a purely visual illustration with absolutely no text — no letters, words, numbers, captions, signs, labels, speech bubbles or writing of any kind anywhere in the image.',
      ].join(' ');

      const imageBuffer = await this.ai.generateImage(prompt, {
        referenceImage,
        aspectRatio: '16:9',
      });
      const key = await this.s3.upload(imageBuffer, 'image/png', 'illustrations');

      const illustration = await this.prisma.illustration.create({
        data: {
          imageUrl: key,
          prompt,
          model: 'google/gemini-2.5-flash-image',
          style,
          tags: [],
        },
      });

      await this.prisma.bookIllustration.create({
        data: { bookId, illustrationId: illustration.id, bookPageId },
      });

      const url = await this.s3.getSignedUrl(key);
      await this.pubsub.publish(illustrationChannel(bookId), {
        type: 'illustration_ready',
        pageNumber,
        url,
      });
    } catch (error) {
      this.logger.error(`Illustration failed for book ${bookId} page ${pageNumber}`, error);
      await this.pubsub.publish(illustrationChannel(bookId), {
        type: 'illustration_failed',
        pageNumber,
      });
    }
  }

  /**
   * BullMQ's Worker is an EventEmitter: an unlistened 'error' event crashes the
   * process. Without this the worker's Redis connection closing during shutdown
   * takes the whole process down.
   */
  @OnWorkerEvent('error')
  onWorkerError(error: Error) {
    this.logger.error('Illustration worker error', error.message);
  }
}
