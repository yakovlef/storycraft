<!-- refreshed: 2026-06-19 -->
# Architecture

**Analysis Date:** 2026-06-19

## System Overview

```text
┌─────────────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js App Router)                   │
│  `frontend/src/app/` — Pages: login, create, stories, characters    │
│  `frontend/src/lib/` — Auth tokens, SSE streaming client            │
└──────────────────┬──────────────────────────────────────────────────┘
                   │ 
                   │ HTTP/SSE with JWT Bearer tokens
                   │
┌──────────────────▼──────────────────────────────────────────────────┐
│                      Backend (Nest.js Modules)                       │
│                      `backend/src/` — Core API                       │
├──────────────────┬──────────────┬──────────────┬────────────────────┤
│  Auth Module     │ Books Module │ Characters   │  StoryTypes Module │
│  (JWT, Google)   │  (CRUD, SSE) │  Module      │  (Read-only)       │
│  `auth/`         │  `books/`    │  `characters/`│  `story-types/`    │
└────────┬─────────┴──────────────┴──────────────┴────────────────────┘
         │
         ├─────────────────┬─────────────────┬──────────────────┐
         │                 │                 │                  │
         ▼                 ▼                 ▼                  ▼
┌─────────────────┐ ┌──────────────┐ ┌───────────────┐ ┌─────────────┐
│ Prisma Service  │ │ Generation   │ │ AI Service    │ │ S3 Service  │
│ (PostgreSQL)    │ │ (Streaming)  │ │ (OpenRouter)  │ │ (S3/Minio)  │
│ `prisma/`       │ │ `generation/`│ │ `ai/`         │ │ `s3/`       │
└────────┬────────┘ └──────┬───────┘ └───────────────┘ └─────────────┘
         │                 │
         │      ┌──────────┴───────────┐
         │      │                      │
         ▼      ▼                      ▼
      ┌──────────────────┐  ┌──────────────────┐
      │  Bull Queue      │  │  Redis PubSub    │
      │  (Illustrations) │  │  (Real-time      │
      │  `illustrations` │  │   streaming)     │
      │  queue           │  │  `redis-pubsub`  │
      └──────────────────┘  └──────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Auth Module | Google OAuth, JWT token generation/refresh | `backend/src/auth/` |
| Books Module | Book CRUD operations, list by user | `backend/src/books/` |
| Characters Module | Character CRUD, manage user characters | `backend/src/characters/` |
| StoryTypes Module | Read story type templates (seeded data) | `backend/src/story-types/` |
| Generation Module | SSE streaming, text generation, paragraph buffering | `backend/src/generation/` |
| AI Service | OpenAI/OpenRouter text generation, scene description, image gen | `backend/src/ai/` |
| S3 Service | Upload/download images and character portraits | `backend/src/s3/` |
| Prisma Service | PostgreSQL ORM, database queries | `backend/src/prisma/` |
| Illustration Processor | Bull Worker — async image generation for each page | `backend/src/generation/illustration.processor.ts` |
| Redis PubSub | Real-time SSE event delivery to client | `backend/src/generation/redis-pubsub.service.ts` |

## Pattern Overview

**Overall:** Multi-layer request-response with real-time streaming and background job queue.

**Key Characteristics:**
- **SSE streaming** for progressive generation (GET `/books/:id/stream`)
- **Background processing** for illustrations (Bull queue with Redis)
- **Redis PubSub** channels for real-time updates sent back to SSE client
- **JWT authentication** on all protected endpoints
- **Prisma data model** with no Template table — uses free-form `Book.prompt` instead

## Layers

**Entry Point Layer (Nest.js Controllers):**
- Purpose: Accept HTTP requests, validate auth, delegate to services
- Location: `backend/src/{module}/{module}.controller.ts`
- Contains: REST endpoints with route decorators (`@Get`, `@Post`, `@UseGuards`)
- Depends on: Services (BooksService, GenerationService, etc.)
- Used by: Frontend via `fetch` and SSE connection

**Business Logic Layer (Nest.js Services):**
- Purpose: Orchestrate domain operations, manage state transitions
- Location: `backend/src/{module}/{module}.service.ts`
- Contains: Core logic (book creation, paragraph flushing, token generation)
- Depends on: Prisma, external APIs (OpenRouter), infrastructure (S3, Redis)
- Used by: Controllers and Processors

**Data Access Layer (Prisma ORM):**
- Purpose: Abstraction over PostgreSQL tables
- Location: `backend/prisma/schema.prisma` (schema), `backend/src/prisma/prisma.service.ts` (service)
- Contains: Models — User, Character, Book, BookPage, StoryType, Illustration, BookIllustration
- Depends on: PostgreSQL database
- Used by: All services

**External Integration Layer:**
- AI (OpenRouter): `backend/src/ai/ai.service.ts`
- Storage (S3/Minio): `backend/src/s3/s3.service.ts`
- Job Queue (Bull): `backend/src/generation/illustration.processor.ts`
- Cache/Pub-Sub (Redis): `backend/src/generation/redis-pubsub.service.ts`

**Frontend Presentation Layer (Next.js):**
- Purpose: Render UI, handle auth state, display real-time streaming
- Location: `frontend/src/app/` (pages), `frontend/src/lib/` (utilities)
- Contains: React Server/Client Components, SSE streaming client
- Depends on: Backend API, localStorage for tokens
- Used by: Browser

## Data Flow

### Primary Request Path: Book Generation Streaming (GET /books/:id/stream)

1. **Frontend initiates stream** (`frontend/src/app/stories/[id]/page.tsx:79`)
   - Client calls `streamSse('/books/:bookId/stream')` when book status is DRAFT
   - Establishes persistent HTTP connection with SSE headers

2. **Generation Controller receives request** (`backend/src/generation/generation.controller.ts:12`)
   - `@Get(':id/stream')` endpoint verifies JWT auth
   - Delegates to `GenerationService.streamBook(bookId, userId, res)`

3. **Generation Service validates and streams** (`backend/src/generation/generation.service.ts:22`)
   - Loads Book + Character + StoryType via Prisma
   - Sets response headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache`
   - Subscribes to Redis channel `book:{bookId}:illustrations` for illustration events
   - Updates book status to GENERATING
   
4. **AI Service generates text stream** (`backend/src/generation/generation.service.ts:92`)
   - `AiService.streamText()` calls OpenRouter API with system + user prompts
   - Yields chunks character-by-character

5. **Paragraph buffering and page creation** (`backend/src/generation/generation.service.ts:96-102`)
   - Accumulates chunks in buffer, splits on `\n\n` (double newline)
   - For each paragraph: creates BookPage in Prisma
   - Emits SSE event `paragraph` with text and pageNumber
   - Emits SSE event `illustration_start` for queue scheduling

6. **Illustration job enqueued** (`backend/src/generation/generation.service.ts:81`)
   - Adds job to Bull queue `illustrations` with pageNumber, sceneText, character info
   - IllustrationProcessor picks up job asynchronously

7. **Illustration generation (background)** (`backend/src/generation/illustration.processor.ts:33`)
   - Worker receives job from Bull queue
   - Downloads character portrait from S3 if exists
   - Calls `AiService.describeScene()` to convert paragraph to visual brief
   - Calls `AiService.generateImage()` with Gemini 2.5 Flash
   - Uploads generated image to S3
   - Creates Illustration + BookIllustration records in Prisma
   - **Publishes to Redis PubSub** with event `illustration_ready` + signed S3 URL

8. **Frontend receives illustration event** (`frontend/src/app/stories/[id]/page.tsx:98-106`)
   - SSE listener receives `illustration_ready` event with URL
   - Updates page state to display image

9. **Generation completes** (`backend/src/generation/generation.service.ts:109-115`)
   - Once all text chunks consumed and buffer flushed
   - Updates book status to READY
   - Emits SSE event `done`
   - Closes response stream

### Secondary Flow: Book Creation (POST /books)

1. **Frontend submits form** (`frontend/src/app/create/page.tsx:70-94`)
   - POST to `/books` with prompt, characterId, storyTypeId, and generation params
   - Receives book ID, redirects to story page with DRAFT status

2. **Books Controller receives** (`backend/src/books/books.controller.ts:33`)
   - Validates characterId belongs to user, storyTypeId exists

3. **Books Service creates record** (`backend/src/books/books.service.ts:73-99`)
   - Validates prompt is non-empty
   - Fetches character and story type
   - Creates Book record with status=DRAFT
   - Returns book with UUID

### Auth Flow: Google OAuth Callback

1. Frontend redirects to `/auth/google` via Google OAuth URL
2. Backend validates token, creates/updates User in Prisma
3. Generates JWT accessToken (15m) and refreshToken (7d)
4. Frontend stores tokens in localStorage
5. Subsequent requests include `Authorization: Bearer {accessToken}` header

**State Management:**
- **Book status** transitions: DRAFT → GENERATING → READY (or FAILED)
- **Page illustrations**: created asynchronously, `illustrationPending` flag tracks UI state
- **Client-side page buffer**: accumulates pages as `paragraph` events arrive
- **Token state**: stored in localStorage, cleared on 401 or logout

## Key Abstractions

**Book Generation Model:**
- Purpose: Represents a children's story with text and illustrations
- Fields: `prompt` (free-form user description), `language`, `ageRange`, `writingStyle`, `lengthParagraphs`
- No Template table — parameters are stored directly on Book
- Example: `backend/prisma/schema.prisma:53-74`
- Pattern: Status machine (DRAFT/GENERATING/READY/FAILED)

**Character Abstraction:**
- Purpose: Reusable character profile for stories
- Fields: `name`, `personality`, `catchphrase`, `appearance`, `style`, `portraitUrl`
- Used in: System prompt composition for AI generation
- Example: `backend/prisma/schema.prisma:25-40`

**Illustration Storage:**
- Purpose: Decouple illustration data from book pages (many-to-many via BookIllustration)
- Model: Illustration stores URL, prompt, model, style; BookIllustration links to Book + BookPage
- Pattern: One illustration per page, but structure allows multiple per page if needed
- Example: `backend/prisma/schema.prisma:89-112`

**StoryType (System Prompt Hint):**
- Purpose: Pre-configured category with systemPromptHint for consistent tone
- Fields: `key`, `title`, `description`, `systemPromptHint`
- Usage: Injected into system message during generation
- Example: `backend/src/generation/generation.service.ts:142`

**SSE Event Protocol:**
- Purpose: Real-time updates from backend to frontend
- Events: `paragraph` (text), `illustration_start`, `illustration_ready` (with URL), `illustration_failed`, `done`, `error`
- Delivery: Redis PubSub → GenerationService → HTTP SSE response
- Implementation: `backend/src/generation/redis-pubsub.service.ts`, `frontend/src/lib/sse.ts`

## Entry Points

**Backend Entry Point:**
- Location: `backend/src/main.ts`
- Triggers: Node.js process startup
- Responsibilities: NestFactory bootstrap, CORS config, listen on PORT (default 3000)

**Frontend Entry Point:**
- Location: `frontend/src/app/page.tsx`
- Triggers: Browser navigation to `/`
- Responsibilities: Redirect authenticated users to `/characters`, unauthenticated to `/login`

**API Entry Points (Protected by JwtAuthGuard):**
- `GET /books` — List user's books
- `GET /books/:id` — Load book with pages + illustrations
- `GET /books/:id/stream` — **Streaming generation** (SSE)
- `POST /books` — Create book and start generation
- `DELETE /books/:id` — Delete book
- `GET /characters` — List user characters
- `POST /characters` — Create character
- `GET /story-types` — List story types

**Auth Entry Points (No guard):**
- `GET /auth/google` — Redirect to Google OAuth
- `GET /auth/callback` — OAuth callback, set tokens in localStorage

## Architectural Constraints

- **Threading:** Node.js single-threaded event loop for main thread; Bull workers run in separate Node processes (configurable concurrency)
- **Global state:** Config service is injected globally via NestFactory. Redis clients are created per subscription to avoid blocking on SUBSCRIBE.
- **Streaming constraint:** SSE connection kept open during entire generation (~30s–5min), client holds AbortController to cancel
- **Illustration async:** Images generated in background queue — no request-response boundary, state synchronized via Redis PubSub
- **Circular imports:** None detected — module dependencies are acyclic (Auth, Books, Characters, StoryTypes are leaf modules)
- **No Template model:** Book stores free-form `prompt` + all generation params directly; no separate template table

## Anti-Patterns

### Blocking Illustration in Request

**What happens:** If illustration generation happened synchronously in the streaming loop, the entire SSE response would block waiting for image generation (30-60s per image).

**Why it's wrong:** 
- User would see text but no images until all text done
- Multiple images would serialize (10 pages × 45s = 7+ minutes)
- Client would timeout or close connection

**Do this instead:** 
- Queue illustrations asynchronously (`backend/src/generation/generation.service.ts:81`)
- Publish completion events via Redis PubSub (`backend/src/generation/illustration.processor.ts:78`)
- Frontend updates UI independently of text streaming

### Storing Portrait Base64 in Database

**What happens:** If portrait images were stored as base64 in the User/Character record, the record would bloat and every fetch would include megabytes of image data.

**Why it's wrong:** 
- Pagination breaks (records too large)
- Memory overhead in ORM layer
- Slow data transfers even when image not needed

**Do this instead:** 
- Store only S3 key in `portraitUrl` (`backend/prisma/schema.prisma:32`)
- Generate signed URL on-demand (`backend/src/books/books.service.ts:50`)
- Frontend receives URL, fetches image separately

### Template Table with Hardcoded Prompts

**What happens:** A Template model was considered but rejected — having separate Template + BookTemplate join would require pre-seeding templates and forking Book creation flow.

**Why it's wrong:** 
- Adds data model complexity
- User prompt flexibility is reduced
- Migrations needed to add new templates

**Do this instead:** 
- Store free-form `prompt` on Book (`backend/prisma/schema.prisma:55`)
- Use StoryType only for system prompt hints, not constraints
- Let user write any prompt they want

## Error Handling

**Strategy:** Three-tier error handling:
1. **Request validation** (controllers) — 400 Bad Request
2. **Authorization** (JwtAuthGuard) — 401 Unauthorized
3. **Business logic** (services) — 404 Not Found, 409 Conflict, throw caught in streamBook

**Patterns:**
- Auth errors throw from guards, caught by NestJS filter
- Resource not found throws NotFoundException (caught as 404)
- Book generation errors caught in try-catch, status set to FAILED, SSE `error` event sent
- Illustration processor errors logged, SSE `illustration_failed` event published

## Cross-Cutting Concerns

**Logging:**
- NestJS Logger injected into services/controllers
- Generation failures logged with bookId and error
- Illustration failures logged with bookId and pageNumber

**Validation:**
- `CreateBookDto` interface enforces types
- Controllers validate existence of characterId, storyTypeId before creating
- Prompt must be non-empty (checked in BooksService.create)

**Authentication:**
- JwtAuthGuard verifies Bearer token on all protected endpoints
- Tokens extracted from Authorization header
- Refresh token stored in database for token rotation

---

*Architecture analysis: 2026-06-19*
