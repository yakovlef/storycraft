# Coding Conventions

**Analysis Date:** 2026-06-19

## Naming Patterns

**Files:**
- Backend (NestJS): `camelCase.ts` for services/controllers/guards
  - Pattern: `[feature].service.ts`, `[feature].controller.ts`, `[feature].module.ts`
  - Example: `books.service.ts`, `auth.guard.ts`
- Frontend (Next.js): `camelCase.tsx` for pages, `camelCase.ts` for utilities
  - Example: `page.tsx`, `auth.ts`, `sse.ts`

**Functions:**
- Verb-based method names using `camelCase`
- Backend services: `findAll()`, `findOne()`, `create()`, `update()`, `delete()`
- Example: `findAll(userId: string)`, `generateTokens(user)`

**Variables:**
- `camelCase` throughout (backend and frontend)
- Inline constants use `camelCase`
- Example: `characterId`, `portraitUrl`, `userId`

**Types & Interfaces:**
- `PascalCase` for type/interface names (e.g., `CreateBookDto`, `Character`, `SseEvent`)
- DTOs (Data Transfer Objects) suffixed with `Dto` (e.g., `CreateCharacterDto`, `UpdateCharacterDto`)
- Backend defines DTOs in-line in service files or interfaces exported from services

## Code Style

**Formatting:**
- Tool: Prettier
- Config file: `/backend/.prettierrc`
- Settings: `singleQuote: true`, `trailingComma: 'all'`
- Format command: `npm run format` (formats `src/**/*.ts` and `test/**/*.ts`)

**Linting:**
- Backend: ESLint v9 with `eslint-config-prettier` and `eslint-plugin-prettier`
- Frontend: ESLint v9 with Next.js config
- Run: `npm run lint` (with `--fix` auto-applied)

**Line length:** Soft limit ~80–100 chars (enforced by formatting on save)

## Import Organization

**Order (Backend - NestJS):**
1. Framework imports (`@nestjs/*`, `nest modules`)
2. Type imports (`type { ... }`)
3. Service/utility imports from local modules
4. Prisma/Database imports
5. External libraries (e.g., OpenAI, AWS)

**Example:**
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
```

**Order (Frontend - Next.js):**
1. React hooks (`use*` imports)
2. Next.js imports (useRouter, useEffect, etc.)
3. Local lib imports (`@/lib/...`)
4. Type definitions

**Example:**
```typescript
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth, getTokens } from '@/lib/auth';
```

**Path Aliases:**
- Frontend only: `@/*` maps to `./src/*` (configured in `tsconfig.json`)
- Use `@/lib/auth`, `@/lib/sse` for utilities

## Error Handling

**Backend Patterns:**
- Use NestJS built-in exceptions: `NotFoundException`, `BadRequestException`, `ConflictException`
- Throw with descriptive messages: `throw new NotFoundException('Book not found')`
- Services validate before operations and throw early
- Controllers delegate to services; services handle all business logic and validation
- Example from `books.service.ts`:
```typescript
if (!data.prompt?.trim()) {
  throw new BadRequestException('prompt is required');
}
```

**Frontend Patterns:**
- Check response status: `if (!res.ok) { ... }`
- Set local error state for user display: `setError('Failed to create story')`
- Routes redirect on auth failure (401): clear tokens and redirect to `/login`
- Example from `create/page.tsx`:
```typescript
if (res.ok) {
  const book = await res.json();
  router.push(`/stories/${book.id}`);
} else {
  setError('Failed to create story');
}
```

## Logging

**Framework:** Native `Logger` from `@nestjs/common` (backend only)

**Patterns:**
- Import: `import { Logger } from '@nestjs/common'`
- Create instance per service: `private readonly logger = new Logger(ServiceName.name)`
- Log errors with context: `this.logger.error(\`Generation failed for book ${bookId}\`, error)`
- Used in generation service for tracking streaming failures
- Frontend: No logging setup (development only via console, if needed)

## Comments

**When to Comment:**
- Explain *why*, not *what* (code should read clearly without comments)
- Document non-obvious business logic or API contract details
- Example: Building system message strings with multiline context

**JSDoc/TSDoc:**
- Not used in this codebase (type hints are explicit via TypeScript)
- Focus on readable function signatures

## Function Design

**Size:** Functions in services are typically 10–50 lines
- Complex flows like streaming split into steps (e.g., `flushParagraph()` in generation service)
- Each method has a single responsibility

**Parameters:**
- Use typed parameters (TypeScript enforced)
- Request user from context: `req.user as { id: string; role?: string }`
- Backend methods include `userId` for authorization
- Example: `findOne(id: string, userId: string)`

**Return Values:**
- Services return Prisma objects directly (decorated with signed URLs for S3)
- Controllers delegate async operations and return service results
- Async generators for streaming: `async *streamText(...): AsyncGenerator<string>`
- Frontend helpers return Promise-based responses: `Promise<Response>`

## Module Design

**Exports:**
- Backend modules: `@Module()` decorator specifies `imports`, `controllers`, `providers`, `exports`
- Modules export services if used elsewhere (e.g., `exports: [AuthService]`)
- Example `auth.module.ts`:
```typescript
@Module({
  imports: [PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, GoogleStrategy, JwtStrategy],
  exports: [AuthService],
})
```

**Barrel Files:**
- Not used; imports target specific files directly

**Service Injection:**
- Use constructor dependency injection
- NestJS `@Injectable()` decorator marks injectable services
- Example:
```typescript
constructor(
  private prisma: PrismaService,
  private s3: S3Service,
  private ai: AiService,
) {}
```

## Controllers & Decorators

**Decorators:**
- Use NestJS decorators: `@Controller()`, `@Get()`, `@Post()`, `@Delete()`, `@UseGuards()`, `@Param()`, `@Body()`, `@Req()`, `@Res()`
- Guard pattern: `@UseGuards(JwtAuthGuard)` for protected routes
- Example:
```typescript
@Controller('books')
@UseGuards(JwtAuthGuard)
export class BooksController { ... }
```

**Method Signatures:**
- Extract user from request: `const user = req.user as { id: string }`
- Controllers call service methods and return results
- Streaming endpoints: manually set response headers and write events

## Guards & Authentication

**Guards:**
- `JwtAuthGuard` extends `AuthGuard('jwt')` for token validation
- `RolesGuard` implements `CanActivate` for role-based access
- `GoogleAuthGuard` for OAuth flow
- Defined in `auth/guards/`

**Roles Decorator:**
- `@Roles(...roles: string[])` for marking role requirements
- `RolesGuard` extracts roles from route handler metadata using `Reflector`

## DTOs & Data Shapes

**Backend:**
- DTOs defined as interfaces in service files: `CreateBookDto`, `CreateCharacterDto`, `UpdateCharacterDto`
- Fields optional/required based on use case (no validation framework; manual checks)
- Example:
```typescript
export interface CreateCharacterDto {
  name: string;
  personality: string;
  catchphrase?: string;
  style: string;
  appearance: string;
}
```

**Frontend:**
- Inline type definitions in page/component files
- Example from `create/page.tsx`:
```typescript
interface Character {
  id: string;
  name: string;
  portraitUrl: string | null;
}
```

## API Patterns

**Backend:**
- RESTful routes: `/books` (GET all, POST create), `/books/:id` (GET one, DELETE)
- Protected with `@UseGuards(JwtAuthGuard)` at controller level
- Streaming endpoint: `GET /books/:id/stream` (server-sent events)

**Frontend:**
- Helper `fetchWithAuth(path, options)` wraps authenticated requests
- Authorization header: `Authorization: Bearer ${accessToken}`
- Redirect to `/login` on 401
- SSE helper `streamSse(path, signal)` for streaming responses

## TypeScript Config

**Backend (`tsconfig.json`):**
- Target: ES2023
- Module: nodenext
- Strict: `strictNullChecks: true`, `forceConsistentCasingInFileNames: true`
- `noImplicitAny: false` (allows implicit any in some cases)
- Decorators enabled: `experimentalDecorators: true`, `emitDecoratorMetadata: true`

**Frontend (`tsconfig.json`):**
- Target: ES2017
- Strict: `strict: true` (full strict mode)
- JSX: `react-jsx`
- Module: esnext

---

*Convention analysis: 2026-06-19*
