import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const storyTypes = [
  {
    key: 'bedtime',
    title: 'Bedtime Story',
    description: 'A classic gentle bedtime tale to wind down the day.',
    systemPromptHint:
      'Write a calm, warm bedtime story with a peaceful, comforting ending. Use soothing language and gentle pacing.',
  },
  {
    key: 'adventure',
    title: 'Adventure',
    description: 'An exciting journey filled with discoveries and brave moments.',
    systemPromptHint:
      'Write an exciting adventure story with vivid action, curiosity, and a satisfying resolution. Keep it kid-safe.',
  },
  {
    key: 'fairytale',
    title: 'Fairy Tale',
    description: 'A magical story with wonders, kindness, and a moral.',
    systemPromptHint:
      'Write a classic fairy-tale with magical elements, a clear moral, and a hopeful ending.',
  },
  {
    key: 'educational',
    title: 'Educational',
    description: 'Learning through a fun, engaging story.',
    systemPromptHint:
      'Write a story that teaches a simple concept naturally through the plot, without lecturing.',
  },
];

async function main() {
  for (const t of storyTypes) {
    await prisma.storyType.upsert({
      where: { key: t.key },
      update: t,
      create: t,
    });
  }
  console.log(`Seeded ${storyTypes.length} story types`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
