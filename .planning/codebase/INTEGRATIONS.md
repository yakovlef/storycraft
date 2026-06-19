# External Integrations

**Analysis Date:** 2026-06-19

## APIs & External Services

**AI & Language Models:**
- OpenRouter - LLM proxy service for multiple AI models
  - SDK/Client: openai 6.37.0 (configured with custom baseURL)
  - Auth: `OPENROUTER_API_KEY` (required)
  - Implementation: `src/ai/ai.service.ts`
  - Models used:
    - Text: `openai/gpt-4o-mini` - Story generation
    - Image: `google/gemini-2.5-flash-image` - Illustration generation
  - Key methods:
    - `generateText()` - Chat completions for story content
    - `streamText()` - Streaming text responses for real-time display
    - `generateImage()` - Image generation with optional reference images
    - `describeScene()` - Visual description synthesis for illustrator prompts

**Authentication & Identity:**
- Google OAuth 2.0
  - SDK/Client: passport-google-oauth20 2.0.0
  - Strategy: `src/auth/strategies/google.strategy.ts`
  - Guard: `src/auth/guards/google-auth.guard.ts`
  - Auth env vars:
    - `GOOGLE_CLIENT_ID` - OAuth app client ID
    - `GOOGLE_CLIENT_SECRET` - OAuth app client secret
    - `GOOGLE_CALLBACK_URL` - Redirect URI (e.g., http://localhost:3000/auth/google/callback)
  - Scope: `email`, `profile`
  - Flow: User → Google OAuth → Backend validates → JWT tokens issued
  - Service: `src/auth/auth.service.ts` - upsert user on first login

## Data Storage

**Relational Database:**
- PostgreSQL 16 (Docker: postgres:16-alpine)
  - Connection: `DATABASE_URL` env var
  - ORM: Prisma 6.19.3
  - Client: @prisma/client 6.19.3
  - Schema: `prisma/schema.prisma`
  - Migrations: `prisma/migrations/`
  - Tables: User, Character, Book, BookPage, Illustration, BookIllustration, StoryType
  - Service: `src/prisma/prisma.service.ts` (global instance)

**File Storage (S3-Compatible):**
- MinIO or AWS S3
  - Client: @aws-sdk/client-s3 3.1046.0
  - Pre-signer: @aws-sdk/s3-request-presigner 3.1046.0
  - Service: `src/s3/s3.service.ts`
  - Config env vars:
    - `S3_ENDPOINT` - MinIO URL (default: http://localhost:9000)
    - `S3_BUCKET` - Bucket name (default: storycraft)
    - `S3_REGION` - Region (default: us-east-1)
    - `S3_ACCESS_KEY` - Access key (default: minioadmin)
    - `S3_SECRET_KEY` - Secret key (default: minioadmin)
  - Storage structure:
    - `characters/` - User-uploaded character portraits
    - `illustrations/` - Generated book illustrations
  - Features:
    - Upload: `upload()` - Store files with UUID-based keys
    - Download: `download()` - Retrieve file binary
    - Pre-signed URLs: `getSignedUrl()` - Temporary read access (3600s default)
    - Delete: `delete()` - Remove files

**Caching & Pub/Sub:**
- Redis 7 (Docker: redis:7-alpine)
  - Port: 6379
  - Volumes: `redis_data:/data` (persistence)
  - Connection config:
    - Host: `REDIS_HOST` (default: localhost)
    - Port: `REDIS_PORT` (default: 6379)
  - Uses:
    - **BullMQ Job Queue**: `src/generation/illustration.processor.ts`
      - Queue: `illustrations`
      - Jobs: Asynchronous illustration generation with retry logic
      - Processor: `IllustrationProcessor` worker
    - **Redis Pub/Sub**: `src/generation/redis-pubsub.service.ts`
      - Publisher: ioredis client for event broadcasts
      - Channels: `illustration:{bookId}` - Real-time progress updates
      - Events: `illustration_start`, `illustration_ready`, `illustration_failed`
      - Consumer: Server-Sent Events (SSE) streaming to frontend

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based with Google OAuth entry point
  - Implementation: `src/auth/auth.service.ts`
  - JWT Strategy: `src/auth/strategies/jwt.strategy.ts`
  - Guard: `src/auth/guards/jwt-auth.guard.ts`

**Token Management:**
- Access Token:
  - Lifespan: 15 minutes
  - Secret: `JWT_SECRET` env var
  - Payload: `{ sub: userId, email, role }`
- Refresh Token:
  - Lifespan: 7 days
  - Secret: `JWT_REFRESH_SECRET` env var
  - Stored in: User.refreshToken (Prisma)
- Token Strategy: HTTP Bearer token in Authorization header
- Refresh endpoint: Validates stored refresh token, reissues both tokens
- Logout: Clears User.refreshToken in database

## Monitoring & Observability

**Error Tracking:**
- Not configured (logs to console/stdout)

**Logging:**
- Console/stdout via NestJS Logger
- Components: `AiService`, `GenerationService`, `IllustrationProcessor`, `RedisPubSubService`
- Error context: Book ID, page number, operation type

**Health Status:**
- No dedicated health check endpoint
- Status tracked in database: `Book.status` enum (DRAFT, GENERATING, READY, FAILED)

## CI/CD & Deployment

**Hosting:**
- Not specified in codebase (TBD)

**Build Outputs:**
- Backend: `dist/` directory (compiled JavaScript)
- Frontend: `.next/` directory with `standalone` output mode (self-contained)

**Container Support:**
- Docker Compose provided: `docker-compose.yml`
  - Services: PostgreSQL, Redis, MinIO
  - Volumes: postgres_data, redis_data, minio_data
  - Dev-only (no app containers defined)

## Webhooks & Callbacks

**Incoming:**
- Google OAuth callback: `/auth/google/callback` (implicit via Passport)

**Outgoing:**
- None (no third-party webhooks)

**Real-time Events (Server-Sent Events):**
- Endpoint: `/generation/stream/:bookId` (implicit in `GenerationService.streamBook()`)
- Channel: Redis pub/sub via `illustrationChannel(bookId)`
- Events sent to client:
  - `paragraph` - Story text paragraph generated
  - `illustration_start` - Illustration job queued
  - `illustration_ready` - Image generated and uploaded to S3
  - `illustration_failed` - Image generation error
  - `done` - Generation complete
  - `error` - Generation failure

## API Integration Points

**Book Generation Flow:**
1. Frontend: POST request to generate book (triggers `GenerationService.streamBook()`)
2. Backend: Opens SSE connection, streams story paragraphs from OpenRouter
3. For each paragraph:
   - Create BookPage in database
   - Send `paragraph` event to client
   - Queue illustration job in BullMQ (`illustrations` queue)
4. Illustration worker (`IllustrationProcessor`):
   - Retrieve character portrait from S3 (if exists)
   - Call `AiService.describeScene()` to create visual prompt
   - Call `AiService.generateImage()` with Google Gemini via OpenRouter
   - Upload result to S3
   - Save Illustration and BookIllustration records
   - Publish `illustration_ready` event via Redis Pub/Sub
5. Frontend: Receives SSE events and renders in real-time

**Authentication Flow:**
1. Frontend: Redirects to `/auth/google` (Passport endpoint)
2. Browser: Redirects to Google OAuth consent screen
3. Google: Redirects to `GOOGLE_CALLBACK_URL` with authorization code
4. Backend: Validates code, exchanges for user profile
5. Backend: Upserts User record, issues JWT tokens
6. Frontend: Stores tokens in localStorage, uses for API requests

## Environment Configuration

**Required env vars for full functionality:**

*Backend:*
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` - OAuth
- `OPENROUTER_API_KEY` - AI generation
- `JWT_SECRET`, `JWT_REFRESH_SECRET` - Token signing
- `DATABASE_URL` - PostgreSQL (example: `postgresql://storycraft:storycraft@localhost:5433/storycraft`)
- `FRONTEND_URL` - CORS origin

*Optional with defaults:*
- `PORT`, `REDIS_HOST`, `REDIS_PORT` - Server/Redis
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` - MinIO/S3

*Frontend:*
- `NEXT_PUBLIC_API_URL` - Backend API (example: `http://localhost:3005`)

**Secrets Location:**
- Backend: `.env` file (NestJS ConfigModule loads via dotenv)
- Frontend: `.env.local` (Next.js convention)
- Never commit: These are in `.gitignore`

---

*Integration audit: 2026-06-19*
