# Constraints (SPEC)

Extracted from SPEC-typed documents: ROADMAP.md, phase-0-infrastructure.md,
phase-1-auth.md, phase-2-templates-books.md, phase-3-ai-generation.md.

NOTE on ROADMAP.md typing: the classifier assigned SPEC via manifest override but
flagged that the content reads as a phased checklist (would heuristically be DOC).
It is treated here as a SPEC-level source of phase scope/sequence; it does not
contradict any other SPEC.

---

## C-stack-versions
- source: /Users/novator/Desktop/storycraft/docs/phase-0-infrastructure.md
- type: nfr
- content:
  - Backend: Nest.js 11
  - Frontend: Next.js 16
  - ORM: Prisma 6 (prisma-client-js)
  - Queues: BullMQ + @nestjs/bullmq
  - DB: PostgreSQL 16 (alpine)
  - Cache/queue: Redis 7 (alpine)
  - S3 storage: MinIO (local), any S3-compatible store (prod)
  - Local Node >= 20.19 recommended (resolved to v22.22.3 per phase-1 notes)

## C-docker-services
- source: /Users/novator/Desktop/storycraft/docs/phase-0-infrastructure.md
- type: protocol
- content: docker-compose services and ports — PostgreSQL :5432 (storycraft/storycraft),
  Redis :6379, MinIO API :9000, MinIO Console :9001 (minioadmin/minioadmin).
  Multi-stage Dockerfiles for backend and frontend; frontend output: "standalone".
  Deploy via Dokploy.

## C-architecture-globals
- source: /Users/novator/Desktop/storycraft/docs/phase-0-infrastructure.md
- type: nfr
- content: PrismaModule is @Global; BullMQ wired in AppModule via BullModule.forRoot;
  S3 module is @Global; AiModule is @Global.

## C-env-vars
- source: /Users/novator/Desktop/storycraft/docs/phase-0-infrastructure.md, docs/phase-1-auth.md, docs/phase-2-templates-books.md, docs/phase-3-ai-generation.md
- type: nfr
- content:
  - backend: DATABASE_URL, REDIS_HOST, REDIS_PORT
  - auth: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL, JWT_SECRET,
    JWT_REFRESH_SECRET, FRONTEND_URL
  - frontend: NEXT_PUBLIC_API_URL
  - s3: S3_ENDPOINT, S3_BUCKET, S3_REGION, S3_ACCESS_KEY, S3_SECRET_KEY
  - ai: OPENAI_API_KEY

## C-schema-user-child
- source: /Users/novator/Desktop/storycraft/docs/phase-1-auth.md
- type: schema
- content:
  - User: id (UUID PK), email (unique), name?, avatar?, googleId (unique),
    refreshToken?, role (USER/ADMIN, default USER), children Child[]
  - Child: id (UUID PK), name, age?, gender?, interests String[], userId
    (FK -> User, cascade delete)

## C-schema-templates-books
- source: /Users/novator/Desktop/storycraft/docs/phase-2-templates-books.md
- type: schema
- content:
  - Template: id (UUID PK), title, description?, coverImage? (S3 key), style?,
    pageCount (Int default 10), isPublished (Boolean), pages TemplatePage[]
  - TemplatePage: id (UUID PK), pageNumber (unique within template), textPrompt,
    imagePrompt?, layout (default "text-left")
  - Book: id (UUID PK), childName, style?, status (BookStatus:
    DRAFT/GENERATING/READY/FAILED), pdfUrl? (S3 key), userId (FK -> User),
    templateId (FK -> Template), pages BookPage[]
  - BookPage: id (UUID PK), pageNumber (unique within book), text?, imageUrl? (S3 key)

## C-api-auth
- source: /Users/novator/Desktop/storycraft/docs/phase-1-auth.md
- type: api-contract
- content:
  - GET /auth/google (GoogleAuthGuard)
  - GET /auth/google/callback (GoogleAuthGuard) -> upsert user -> redirect to frontend with tokens
  - POST /auth/refresh (body: {userId, refreshToken}) -> new token pair
  - POST /auth/logout (JwtAuthGuard)
  - GET /auth/me (JwtAuthGuard)
  - Children (all JwtAuthGuard): GET /children, GET /children/:id, POST /children,
    PATCH /children/:id, DELETE /children/:id
  - JWT: access token 15 min (Authorization: Bearer), refresh token 7 days (stored
    in User.refreshToken + localStorage)

## C-api-templates-books
- source: /Users/novator/Desktop/storycraft/docs/phase-2-templates-books.md
- type: api-contract
- content:
  - Templates (public): GET /templates, GET /templates/:id
  - Templates (JWT + ADMIN via RolesGuard/@Roles): GET /templates/admin,
    POST /templates, PATCH /templates/:id, DELETE /templates/:id,
    POST /templates/:id/cover (multipart), POST /templates/:id/pages,
    PATCH /templates/pages/:pageId, DELETE /templates/pages/:pageId
  - Books (all JwtAuthGuard): GET /books, GET /books/:id,
    POST /books (body: {templateId, childName, style?}), DELETE /books/:id

## C-api-generation
- source: /Users/novator/Desktop/storycraft/docs/phase-3-ai-generation.md
- type: api-contract
- content:
  - POST /books/:id/generate (JwtAuthGuard) -> enqueue BullMQ "generation" job
  - GET /books/jobs/:jobId (JwtAuthGuard) -> job state + progress

## C-s3-conventions
- source: /Users/novator/Desktop/storycraft/docs/phase-2-templates-books.md, docs/phase-3-ai-generation.md
- type: protocol
- content: S3 module uses @aws-sdk/client-s3 (MinIO-compatible), forcePathStyle: true,
  keys formatted {folder}/{uuid}; illustrations stored under illustrations/.

## C-ai-generation
- source: /Users/novator/Desktop/storycraft/docs/phase-3-ai-generation.md
- type: protocol
- content:
  - generateText: gpt-4o-mini, system prompt = children's writer (Russian), style
    param, max_tokens 500, temperature 0.8 -> page text
  - generateImage: dall-e-3, 1024x1024, base64 -> Buffer (PNG), prompt includes
    child name + style + "safe for children"
  - GenerationProcessor: load book + template + pages, set GENERATING, per page
    generate text (+ image if imagePrompt), upload image to S3, update
    BookPage.text/imageUrl, update job progress 0-100; success -> READY,
    error -> FAILED.

## C-phase-sequence
- source: /Users/novator/Desktop/storycraft/ROADMAP.md
- type: nfr
- content: MVP phase order and status — Phase 0 Infra [DONE], Phase 1 Auth [DONE],
  Phase 2 Templates & Books [DONE], Phase 3 AI Generation [DONE],
  Phase 4 PDF (Puppeteer render -> BullMQ PDF job -> S3 -> download) [pending],
  Phase 5 Subscriptions/Stripe (Subscription schema, access gating, webhooks) [pending],
  Post-MVP: ratings, referral program, Paddle as alternative payment provider.

count: 12 constraints (api-contract: 3, schema: 2, nfr: 4, protocol: 3) across 5 SPECs
