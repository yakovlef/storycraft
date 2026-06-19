# Testing Patterns

**Analysis Date:** 2026-06-19

## Test Framework

**Runner:**
- Jest v30
- Config: Package.json `jest` field + `test/jest-e2e.json` for E2E tests
- Located: `/backend/package.json` (lines 75–91)

**Assertion Library:**
- Jest built-in (expect API)

**Run Commands:**
```bash
npm run test              # Run all unit tests
npm run test:watch       # Watch mode (re-run on file change)
npm run test:cov         # Generate coverage report
npm run test:debug       # Debug tests with Node inspector
npm run test:e2e         # Run E2E tests only
```

**Test Environment:**
- Node environment (`testEnvironment: "node"`)
- TypeScript compiled on-the-fly via `ts-jest`

## Test File Organization

**Location:**
- Co-located with implementation files in `src/`
- Pattern: `[feature].spec.ts` in same directory as `[feature].ts`
- Example: `src/app.controller.spec.ts` tests `src/app.controller.ts`

**Naming:**
- `*.spec.ts` for unit tests
- `*.e2e-spec.ts` for end-to-end tests
- E2E tests run with config: `test/jest-e2e.json`

**Current Test Coverage:**
- Only 1 unit test file exists: `src/app.controller.spec.ts`
- 1 E2E test exists: `test/app.e2e-spec.ts`
- **Status: Sparse** — Most business logic (services, guards, controllers) is untested
- No test coverage requirements enforced (Jest can generate coverage, but not required)

## Test Structure

**Unit Test Pattern:**
```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
});
```

**Patterns Observed:**
- Use `Test.createTestingModule()` to create isolated test module
- Call `.compile()` to finalize module setup
- Use `.get<Type>(Type)` to retrieve service/controller instances
- Jest `describe()` groups test cases; `it()` defines individual tests
- `beforeEach()` runs setup before each test (async module creation)

## Mocking

**Framework:** Jest built-in (no dedicated mocking library)

**Strategy:** Not extensively used in current codebase
- Test module creation allows overriding providers
- Would replace real services with mocks before `.compile()`

**Example Mocking Pattern (not yet in codebase, but Jest-standard):**
```typescript
const mockService = {
  findAll: jest.fn().mockResolvedValue([]),
  findOne: jest.fn().mockResolvedValue({}),
};

const app = await Test.createTestingModule({
  controllers: [BooksController],
  providers: [
    { provide: BooksService, useValue: mockService },
  ],
}).compile();
```

**What to Mock:**
- External services (S3Service, AiService, PrismaService)
- Database calls during unit tests
- External API calls (OpenAI, OpenRouter)

**What NOT to Mock:**
- Core business logic (test the actual code path)
- Simple utilities
- Framework-provided services (prefer real instances for integration tests)

## Fixtures and Factories

**Test Data:**
- Not present in current codebase
- Would be located in `test/fixtures/` or `test/factories/`

**Recommended Pattern** (for future tests):
```typescript
// test/factories/book.factory.ts
export function createMockBook(overrides = {}) {
  return {
    id: 'test-id',
    userId: 'user-id',
    prompt: 'Test prompt',
    status: 'DRAFT',
    ...overrides,
  };
}
```

## Coverage

**Requirements:** None enforced
- Jest can generate coverage reports via `npm run test:cov`
- Coverage output written to `coverage/` (git-ignored)
- No minimum threshold configured

**View Coverage:**
```bash
npm run test:cov    # Generates coverage report
open coverage/lcov-report/index.html  # View HTML report
```

## Test Types

**Unit Tests:**
- Scope: Single service/controller/guard in isolation
- Approach: Create TestingModule with real/mocked dependencies
- Example: `app.controller.spec.ts` tests `AppController.getHello()` directly
- Current count: 1 test

**Integration Tests:**
- Not present in codebase
- Would test service + Prisma/external integrations
- Example: test full book creation flow with real DB

**E2E Tests:**
- Framework: Jest with supertest (HTTP testing library)
- Located: `test/app.e2e-spec.ts`, `test/jest-e2e.json`
- Approach: Start full NestJS app, make HTTP requests, assert responses
- Current count: 1 test (basic setup)

## Common Patterns

**Async Testing:**
```typescript
describe('async operations', () => {
  it('should handle promises', async () => {
    const result = await service.findOne('id');
    expect(result).toBeDefined();
  });
});
```

**Error Testing:**
```typescript
describe('error handling', () => {
  it('should throw NotFoundException', async () => {
    await expect(service.findOne('invalid-id')).rejects.toThrow(
      NotFoundException,
    );
  });
});
```

## Missing Test Coverage

**Critical untested areas:**
- `BooksService`: Create, findOne, findAll, delete logic
- `CharactersService`: Create, update, delete (including S3 integration)
- `GenerationService`: Stream book flow (complex async/streaming)
- `AuthService`: Token generation, refresh, validation
- `AiService`: Text generation, image generation, scene description
- `JwtAuthGuard`, `RolesGuard`: Guard logic
- All controllers beyond AppController
- Frontend: No tests present

**Risk Impact:**
- High: Streaming and AI generation have no tests (failures hard to catch)
- Medium: Auth flows untested (security concern)
- Medium: Business logic (character/book management) untested

## Test Commands Reference

```bash
# Development
npm run test                  # One-time run
npm run test:watch          # Auto-re-run on changes
npm run test -- --testNamePattern="pattern"  # Run specific tests

# Debugging
npm run test:debug          # Inspect with Node debugger

# Coverage
npm run test:cov            # Generate coverage report
npm run test:cov -- --collectCoverageFrom="src/**/*.ts"

# E2E
npm run test:e2e            # Run .e2e-spec.ts files only
```

## Future Testing Strategy

**Priority order for adding tests:**
1. Auth service (token generation, validation)
2. Book/character services (CRUD operations)
3. Generation service (streaming flow)
4. Guards and decorators
5. Frontend utilities (auth.ts, sse.ts)
6. Controllers (integration tests)

**Recommended approach:**
- Start with unit tests for services (easiest to isolate)
- Add mocks for Prisma (use `jest.fn()` mocks)
- Use factories for consistent test data
- Then add integration tests for full flows

---

*Testing analysis: 2026-06-19*
