import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

// BillingModule reads these through getOrThrow, so they must exist before compile.
process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
process.env.STRIPE_PRICE_ID = 'price_gating_123';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_gating_secret';
process.env.JWT_SECRET = 'e2e-test-jwt-secret';
process.env.FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:3000';

type Fixture = {
  id: string;
  email: string;
  token: string;
  characterId: string;
};

describe('Books generation gating (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwt: JwtService;

  let free: Fixture;
  let paid: Fixture;
  let admin: Fixture;
  let storyTypeId: string;
  let freeBookId: string;

  const userIds: string[] = [];

  async function seedUser(suffix: string, role: 'USER' | 'ADMIN') {
    const user = await prisma.user.create({
      data: {
        email: `gating-${suffix}@e2e.test`,
        googleId: `gating-e2e-${suffix}`,
        role,
      },
    });
    userIds.push(user.id);
    const character = await prisma.character.create({
      data: {
        name: `Hero ${suffix}`,
        personality: 'brave',
        style: 'watercolor',
        appearance: 'small and round',
        userId: user.id,
      },
    });
    return {
      id: user.id,
      email: user.email,
      token: jwt.sign({ sub: user.id, email: user.email, role }),
      characterId: character.id,
    };
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ rawBody: true });
    await app.init();

    prisma = app.get(PrismaService);
    jwt = new JwtService({ secret: process.env.JWT_SECRET });

    free = await seedUser('free', 'USER');
    paid = await seedUser('paid', 'USER');
    admin = await seedUser('admin', 'ADMIN');

    await prisma.subscription.create({
      data: {
        userId: paid.id,
        stripeCustomerId: 'cus_gating',
        stripeSubscriptionId: 'sub_gating',
        stripePriceId: 'price_gating_123',
        status: 'active',
        currentPeriodEnd: new Date(1800000000 * 1000),
      },
    });

    const storyType = await prisma.storyType.create({
      data: {
        key: `gating-${Date.now()}`,
        title: 'Bedtime',
        description: 'A calm story',
        systemPromptHint: 'be calm',
      },
    });
    storyTypeId = storyType.id;

    const book = await prisma.book.create({
      data: { prompt: 'a quiet night', userId: free.id },
    });
    freeBookId = book.id;
  });

  afterAll(async () => {
    await prisma.book.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.character.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.subscription.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.storyType.deleteMany({ where: { id: storyTypeId } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  function createBook(who: Fixture) {
    return request(app.getHttpServer())
      .post('/books')
      .set('Authorization', `Bearer ${who.token}`)
      .send({
        prompt: 'a story about a brave hedgehog',
        characterId: who.characterId,
        storyTypeId,
      });
  }

  describe('gated generation endpoints', () => {
    it('refuses POST /books with 402 and a machine-readable code', async () => {
      const res = await createBook(free).expect(402);
      expect(res.body).toMatchObject({ code: 'SUBSCRIPTION_REQUIRED' });
    });

    it('refuses GET /books/:id/stream with 402 before any SSE byte', async () => {
      const res = await request(app.getHttpServer())
        .get(`/books/${freeBookId}/stream`)
        .set('Authorization', `Bearer ${free.token}`)
        .expect(402);
      expect(res.body).toMatchObject({ code: 'SUBSCRIPTION_REQUIRED' });
      expect(res.headers['content-type']).not.toContain('text/event-stream');
    });

    it('allows POST /books for an active subscriber', async () => {
      await createBook(paid).expect(201);
    });

    it('allows POST /books for an ADMIN with no subscription', async () => {
      await createBook(admin).expect(201);
    });
  });

  describe('read access stays open without a subscription (D-15)', () => {
    it('GET /books returns 200', async () => {
      await request(app.getHttpServer())
        .get('/books')
        .set('Authorization', `Bearer ${free.token}`)
        .expect(200);
    });

    it('GET /books/:id returns 200', async () => {
      await request(app.getHttpServer())
        .get(`/books/${freeBookId}`)
        .set('Authorization', `Bearer ${free.token}`)
        .expect(200);
    });

    it('GET /characters returns 200', async () => {
      await request(app.getHttpServer())
        .get('/characters')
        .set('Authorization', `Bearer ${free.token}`)
        .expect(200);
    });

    it('GET /story-types returns 200', async () => {
      await request(app.getHttpServer())
        .get('/story-types')
        .set('Authorization', `Bearer ${free.token}`)
        .expect(200);
    });

    it('DELETE /books/:id works — deleting your own book is not generation', async () => {
      const doomed = await prisma.book.create({
        data: { prompt: 'to be removed', userId: free.id },
      });

      await request(app.getHttpServer())
        .delete(`/books/${doomed.id}`)
        .set('Authorization', `Bearer ${free.token}`)
        .expect(200);
    });
  });
});
