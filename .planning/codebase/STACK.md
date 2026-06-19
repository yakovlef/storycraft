# Technology Stack

**Analysis Date:** 2026-06-19

## Languages

**Primary:**
- TypeScript 5.7.3 - Used in both backend (NestJS) and frontend (Next.js)

**Secondary:**
- JavaScript - Configuration files (ESLint, PostCSS)

## Runtime

**Environment:**
- Node.js (version not pinned in package.json, likely 18+)

**Package Manager:**
- npm - Monorepo with separate workspaces: `backend/` and `frontend/`
- Lockfile: Present (implied by standard npm workflow)

## Frameworks

**Backend Core:**
- NestJS 11.0.1 - Full-stack TypeScript framework for backend services
- @nestjs/common 11.0.1 - Core NestJS utilities
- @nestjs/core 11.0.1 - NestJS framework core
- @nestjs/platform-express 11.0.1 - Express.js integration

**Backend Configuration & Validation:**
- @nestjs/config 4.0.4 - Environment variable management
- dotenv 17.4.2 - .env file parsing (dev dependency)

**Frontend Core:**
- Next.js 16.2.6 - React metaframework for server-side rendering and static generation
- React 19.2.4 - UI library
- React DOM 19.2.4 - DOM utilities

**Frontend Styling:**
- Tailwind CSS 4 - Utility-first CSS framework
- @tailwindcss/postcss 4 - PostCSS plugin for Tailwind CSS
- PostCSS - CSS transformation tool

## Key Dependencies

**Database & ORM:**
- Prisma 6.19.3 - TypeScript ORM with SQL migrations
  - Provider: PostgreSQL (via `prisma/schema.prisma`)
  - Client: @prisma/client 6.19.3

**Authentication & Authorization:**
- @nestjs/jwt 11.0.2 - JWT token generation and validation
- @nestjs/passport 11.0.5 - Passport.js integration
- passport 0.7.0 - Pluggable authentication middleware
- passport-jwt 4.0.1 - JWT strategy for Passport
- passport-google-oauth20 2.0.0 - Google OAuth 2.0 strategy
- @types/passport-google-oauth20 2.0.17 - TypeScript types
- @types/passport-jwt 4.0.1 - TypeScript types

**Queue & Job Processing:**
- @nestjs/bullmq 11.0.4 - BullMQ integration for NestJS
- bullmq 5.76.8 - Redis-based task queue for background job processing

**Caching & Real-time Communication:**
- ioredis 5.11.1 - Redis client for pub/sub and caching

**File Upload & Storage:**
- multer 2.1.1 - HTTP file upload middleware
- @aws-sdk/client-s3 3.1046.0 - AWS S3 client (supports MinIO)
- @aws-sdk/s3-request-presigner 3.1046.0 - Pre-signed URL generation for S3

**AI Integration:**
- openai 6.37.0 - OpenAI SDK (used with OpenRouter proxy)

**PDF Generation:**
- pdf-lib 1.17.1 - PDF manipulation and generation library (dev dependency)
- puppeteer 25.0.4 - Headless browser for PDF generation (dev dependency)

**Utilities:**
- rxjs 7.8.1 - Reactive extensions for async operations
- reflect-metadata 0.2.2 - Metadata reflection API for decorators

## Testing Frameworks

**Test Runner:**
- Jest 30.0.0 - Testing framework
- ts-jest 29.2.5 - TypeScript support for Jest
- @nestjs/testing 11.0.1 - NestJS testing utilities
- supertest 7.0.0 - HTTP assertion library for Express/NestJS

**Configuration:**
- jest.config in `backend/package.json`
- Test files: `*.spec.ts` pattern
- Coverage directory: `./coverage`

## Linting & Code Quality

**Formatting:**
- Prettier 3.4.2 - Code formatter
  - Config: `.prettierrc` with single quotes and trailing commas

**Linting:**
- ESLint 9.18.0 - JavaScript linter
- @eslint/js 9.18.0 - ESLint recommended rules
- typescript-eslint 8.20.0 - TypeScript support
- eslint-config-prettier 10.0.1 - Disable ESLint rules that conflict with Prettier
- eslint-plugin-prettier 5.2.2 - Prettier integration

**Configs:**
- Backend: `eslint.config.mjs`
- Frontend: `eslint.config.mjs`

## Build Tools

**Backend:**
- TypeScript 5.7.3 - Compilation to ES2023 JavaScript
- tsconfig-paths 4.2.0 - TypeScript path mapping support
- ts-loader 9.5.2 - TypeScript loader for bundlers
- ts-node 10.9.2 - Execute TypeScript directly without compilation
- NestJS CLI 11.0.0 - Build and dev server (`nest build`, `nest start`)
- source-map-support 0.5.21 - Source map error stack traces

**Frontend:**
- Next.js 16.2.6 - Handles compilation and bundling
- Output mode: `standalone` (self-contained server binary)

## Database

**Primary:**
- PostgreSQL 16 (Docker image: postgres:16-alpine)
  - Connection string via `DATABASE_URL` env var
  - Schema: `prisma/schema.prisma`
  - Migrations: `prisma/migrations/`

**Schema Highlight:**
- Relational: User, Character, Book, BookPage, Illustration, BookIllustration
- Enums: BookStatus (DRAFT, GENERATING, READY, FAILED), Role (USER, ADMIN)

## Caching & Queues

**Redis:**
- Redis 7-alpine (Docker image)
- Ports: 6379 (app), 6379 (Docker)
- Connections:
  - BullMQ: Job queue for illustration processing
  - RedisPubSubService: Real-time event streaming with ioredis

## File Storage

**S3-Compatible:**
- MinIO (Docker image: minio/minio:latest)
- Ports: 9000 (API), 9001 (Console)
- Client: @aws-sdk/client-s3 with custom endpoint configuration
- Buckets: `storycraft` (default)
- Credentials: minioadmin/minioadmin (default)
- Use cases: Character portraits, generated illustrations

## Configuration

**Environment Variables:**

*Backend (`.env`):**
- `PORT` - Server port (default: 3000)
- `FRONTEND_URL` - Frontend origin for CORS
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_HOST` - Redis host (default: localhost)
- `REDIS_PORT` - Redis port (default: 6379)
- `S3_ENDPOINT` - MinIO/S3 endpoint (default: http://localhost:9000)
- `S3_BUCKET` - S3 bucket name (default: storycraft)
- `S3_REGION` - S3 region (default: us-east-1)
- `S3_ACCESS_KEY` - S3/MinIO access key (default: minioadmin)
- `S3_SECRET_KEY` - S3/MinIO secret key (default: minioadmin)
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `GOOGLE_CALLBACK_URL` - Google OAuth callback URL
- `JWT_SECRET` - Secret for access token signing
- `JWT_REFRESH_SECRET` - Secret for refresh token signing
- `OPENROUTER_API_KEY` - OpenRouter API key for AI models

*Frontend (`.env.local`):**
- `NEXT_PUBLIC_API_URL` - Backend API URL (default: http://localhost:3005)

**Build Configuration:**
- `backend/tsconfig.json` - NestJS TypeScript settings
- `backend/tsconfig.build.json` - Build-specific config
- `frontend/tsconfig.json` - Next.js TypeScript settings
- `frontend/next.config.ts` - Next.js configuration (standalone output)
- `frontend/postcss.config.mjs` - Tailwind CSS PostCSS config
- `backend/prisma.config.ts` - Prisma configuration (schema path, seed script)

## Platform Requirements

**Development:**
- Node.js 18+ (inferred)
- npm 8+ (implied)
- Docker & Docker Compose for local database/Redis/MinIO
- PostgreSQL 16 client tools (optional, for direct DB access)

**Production:**
- Node.js 18+ runtime
- PostgreSQL 14+ database
- Redis 6+ for queues and pub/sub
- S3-compatible object storage (AWS S3, MinIO, etc.)
- OpenRouter API access for AI features

---

*Stack analysis: 2026-06-19*
