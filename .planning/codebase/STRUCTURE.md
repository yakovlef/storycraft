# Codebase Structure

**Analysis Date:** 2026-06-19

## Directory Layout

```
storycraft/
├── backend/                        # Nest.js API server
│   ├── src/
│   │   ├── main.ts                # Entry point (bootstrap)
│   │   ├── app.module.ts          # Root module (imports all)
│   │   ├── app.controller.ts      # Health check endpoint
│   │   ├── auth/                  # Authentication & authorization
│   │   │   ├── auth.service.ts    # Google OAuth, token generation
│   │   │   ├── auth.controller.ts # Callback, refresh endpoints
│   │   │   ├── guards/            # JwtAuthGuard
│   │   │   └── strategies/        # Passport strategies
│   │   ├── books/                 # Book CRUD operations
│   │   │   ├── books.controller.ts
│   │   │   ├── books.service.ts
│   │   │   └── books.module.ts
│   │   ├── characters/            # User characters management
│   │   │   ├── characters.controller.ts
│   │   │   ├── characters.service.ts
│   │   │   └── characters.module.ts
│   │   ├── story-types/           # Static story type templates
│   │   │   ├── story-types.controller.ts
│   │   │   ├── story-types.service.ts
│   │   │   └── story-types.module.ts
│   │   ├── generation/            # Book streaming & illustrations
│   │   │   ├── generation.controller.ts    # GET /books/:id/stream
│   │   │   ├── generation.service.ts       # Paragraph buffering, AI calls
│   │   │   ├── illustration.processor.ts   # Bull worker for images
│   │   │   ├── redis-pubsub.service.ts     # Real-time event delivery
│   │   │   ├── channels.ts                 # Redis channel names
│   │   │   └── generation.module.ts
│   │   ├── ai/                    # OpenRouter integration
│   │   │   ├── ai.service.ts
│   │   │   └── ai.module.ts
│   │   ├── s3/                    # S3/Minio storage
│   │   │   ├── s3.service.ts
│   │   │   └── s3.module.ts
│   │   └── prisma/                # Database ORM
│   │       ├── prisma.service.ts
│   │       └── prisma.module.ts
│   ├── prisma/
│   │   ├── schema.prisma          # Postgres data model
│   │   └── seed.ts                # Initialize StoryTypes
│   ├── test/
│   │   └── app.e2e-spec.ts
│   ├── dist/                      # Compiled output (gitignored)
│   ├── node_modules/              # Dependencies
│   ├── package.json
│   ├── tsconfig.json
│   └── nest-cli.json
├── frontend/                       # Next.js client app
│   ├── src/
│   │   ├── app/                   # Next.js App Router pages
│   │   │   ├── page.tsx           # Root / → redirect based on auth
│   │   │   ├── layout.tsx         # Global layout (html, head)
│   │   │   ├── login/page.tsx     # Login with Google button
│   │   │   ├── welcome/page.tsx   # Post-auth welcome
│   │   │   ├── characters/        # Character management
│   │   │   │   ├── page.tsx       # List & create inline
│   │   │   │   └── new/page.tsx   # Create new character form
│   │   │   ├── create/page.tsx    # Create story form
│   │   │   ├── stories/           # Story reading/generation
│   │   │   │   ├── page.tsx       # List stories
│   │   │   │   └── [id]/page.tsx  # Stream & display generated story
│   │   │   └── auth/callback/page.tsx  # OAuth callback handler
│   │   └── lib/
│   │       ├── auth.ts            # Token management, fetchWithAuth()
│   │       └── sse.ts             # SSE streaming parser & async generator
│   ├── public/                    # Static assets
│   ├── node_modules/
│   ├── .next/                     # Build output (gitignored)
│   ├── package.json
│   ├── next.config.js
│   └── tsconfig.json
├── .planning/                     # GSD project planning
│   ├── codebase/                  # Codebase analysis docs
│   ├── roadmap/
│   └── ...
├── docs/                          # User-facing documentation
├── templates/                     # Design templates (if any)
└── docker-compose.yml             # Local dev: Postgres, Redis, Minio
```

## Directory Purposes

**Backend Core (`backend/src/`):**
- **auth/** — Google OAuth via Passport, JWT token generation/refresh
- **books/** — CRUD operations for Book model, fetch with relations
- **characters/** — Create, list, update user characters
- **story-types/** — Read-only endpoint for seeded story type templates
- **generation/** — SSE streaming controller + text/paragraph buffering service + async image processor
- **ai/** — OpenRouter API wrapper for text generation, scene description, image generation
- **s3/** — S3/Minio wrapper for portrait and illustration upload/download
- **prisma/** — Database connection, ORM service

**Frontend Pages (`frontend/src/app/`):**
- **Root `page.tsx`** — Auth check, redirect to /login or /characters
- **`login/page.tsx`** — Google OAuth button
- **`welcome/page.tsx`** — Post-auth landing
- **`characters/`** — List user characters, inline creation, or `/new` form
- **`create/page.tsx`** — Story creation form (character, prompt, generation options)
- **`stories/[id]/page.tsx`** — **Main streaming UI** — real-time text + illustrations
- **`auth/callback/page.tsx`** — OAuth callback, store tokens

**Frontend Utilities (`frontend/src/lib/`):**
- **`auth.ts`** — Token storage/retrieval, `fetchWithAuth()` helper, Google login URL
- **`sse.ts`** — Parse SSE stream, async generator for event consumption

**Prisma Schema (`backend/prisma/`):**
- **`schema.prisma`** — Database tables: User, Character, Book, BookPage, StoryType, Illustration, BookIllustration
- **`seed.ts`** — Populate StoryType records on first run

## Key File Locations

**Backend Entry Points:**
- `backend/src/main.ts` — NestFactory bootstrap
- `backend/src/app.module.ts` — Root module, imports all feature modules
- `backend/src/generation/generation.controller.ts` — SSE endpoint `/books/:id/stream`

**Frontend Entry Points:**
- `frontend/src/app/page.tsx` — Root `/` page with auth redirect logic
- `frontend/src/app/layout.tsx` — Global HTML structure, CSS imports

**API Controllers (Protected by JwtAuthGuard):**
- `backend/src/books/books.controller.ts` — GET /books, POST /books, GET /books/:id, DELETE /books/:id
- `backend/src/generation/generation.controller.ts` — GET /books/:id/stream (SSE)
- `backend/src/characters/characters.controller.ts` — Character CRUD
- `backend/src/story-types/story-types.controller.ts` — GET /story-types

**Core Services:**
- `backend/src/generation/generation.service.ts` — Streaming logic, paragraph buffering, illustration queueing
- `backend/src/books/books.service.ts` — Book create/fetch/delete
- `backend/src/ai/ai.service.ts` — OpenRouter API calls (text, scene description, image)
- `backend/src/s3/s3.service.ts` — Upload/download images
- `backend/src/prisma/prisma.service.ts` — Database connection

**Streaming Implementation:**
- Backend: `backend/src/generation/generation.service.ts:22-128` (streamBook method)
- Frontend: `frontend/src/app/stories/[id]/page.tsx:79` (streamSse call)
- SSE Parser: `frontend/src/lib/sse.ts`

**Data Model:**
- `backend/prisma/schema.prisma` — All tables and relations

## Naming Conventions

**Files:**
- Controllers: `{module}.controller.ts`
- Services: `{module}.service.ts`
- Modules: `{module}.module.ts`
- Tests: `{name}.spec.ts` or `{name}.e2e-spec.ts`
- Pages: `page.tsx` (Next.js convention)
- Parameters: `[param].tsx` (Next.js dynamic segments)

**Directories:**
- Feature modules: `backend/src/{plural-kebab}` (e.g., `characters`, `story-types`, `generation`)
- Pages: `frontend/src/app/{segment}/{page}.tsx` or `frontend/src/app/{segment}/[param]/page.tsx`
- Utilities: `frontend/src/lib/` (no subdirectories)

**Classes/Services:**
- UpperCamelCase: `GenerationService`, `BooksController`, `AiService`
- Suffixes: Service, Controller, Module, Processor, Guard, Strategy

**Functions/Variables:**
- camelCase: `streamSse()`, `fetchWithAuth()`, `illustrationChannel()`
- Constants (non-class): UPPER_SNAKE_CASE (e.g., `TEXT_MODEL`, `OPENROUTER_BASE`)

**Database Models (Prisma):**
- PascalCase: `User`, `Book`, `Character`, `StoryType`, `BookPage`, `Illustration`
- Relations: `user`, `book`, `character`, `storyType` (camelCase)

## Where to Add New Code

**New Feature (e.g., PDF export):**
- Primary code: `backend/src/books/books.service.ts` (add method)
- Controller: `backend/src/books/books.controller.ts` (add endpoint)
- Tests: `backend/src/books/books.service.spec.ts` (create if not exists)
- Frontend: `frontend/src/app/stories/[id]/page.tsx` (add button/handler)

**New API Module (e.g., chapters):**
- Create: `backend/src/chapters/` directory
- Add: `chapters.controller.ts`, `chapters.service.ts`, `chapters.module.ts`
- Import: Register in `backend/src/app.module.ts`
- Schema: Add Chapter model to `backend/prisma/schema.prisma`, run migration

**New Frontend Page (e.g., /publish):**
- Create: `frontend/src/app/publish/page.tsx`
- Utils: Add helpers to `frontend/src/lib/` if needed
- Auth: Use `JwtAuthGuard` pattern from other pages (check tokens with `getTokens()`)

**Utilities/Helpers:**
- Shared: `frontend/src/lib/{name}.ts`
- Backend helpers: Add directly to service file or `backend/src/common/` if > 100 LOC

**Configuration:**
- Environment: `.env` (not committed) — see `backend/src/main.ts` and Nest ConfigModule
- Prisma config: `backend/prisma.config.ts`
- Next.js config: `frontend/next.config.js`

## Special Directories

**`backend/dist/`:**
- Purpose: Compiled TypeScript output
- Generated: `npm run build` via tsc
- Committed: No (gitignored)

**`frontend/.next/`:**
- Purpose: Next.js build cache and output
- Generated: `npm run build`
- Committed: No (gitignored)

**`backend/prisma/`:**
- Purpose: Prisma schema + migrations
- Migrations: Auto-generated by `prisma migrate`
- Committed: Yes (schema.prisma, migrations/)

**`.planning/`:**
- Purpose: GSD project artifacts (phases, roadmap, analysis)
- Committed: Yes

**`templates/`:**
- Purpose: Design templates or static assets
- Committed: Yes

---

*Structure analysis: 2026-06-19*
