import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GenerationService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('generation') private generationQueue: Queue,
  ) {}

  async startGeneration(bookId: string, userId: string) {
    const book = await this.prisma.book.findFirst({
      where: { id: bookId, userId },
    });

    if (!book) throw new NotFoundException('Book not found');
    if (book.status === 'GENERATING') return { message: 'Already generating' };

    await this.prisma.book.update({
      where: { id: bookId },
      data: { status: 'GENERATING' },
    });

    const job = await this.generationQueue.add('generate-book', { bookId });
    return { jobId: job.id, message: 'Generation started' };
  }

  async getJobStatus(jobId: string) {
    const job = await this.generationQueue.getJob(jobId);
    if (!job) return null;
    const state = await job.getState();
    return { jobId: job.id, state, progress: job.progress };
  }
}
