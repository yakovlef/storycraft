# Phase 4: Subscriptions & Payments - Pattern Map

**Mapped:** 2026-08-13
**Files analyzed:** 20
**Analogs found:** 18 / 20

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `backend/src/billing/billing.module.ts` | module | — | `backend/src/characters/characters.module.ts` | exact |
| `backend/src/billing/billing.controller.ts` | controller | request-response + event-driven (webhook) | `backend/src/characters/characters.controller.ts` (CRUD routes) + `backend/src/generation/generation.controller.ts` (2nd `@Controller('books')`, per-route guard shape) | role-match (composite) |
| `backend/src/billing/billing.service.ts` | service | CRUD + external-API (Stripe) | `backend/src/characters/characters.service.ts` (external-API-call-then-persist shape) | role-match |
| `backend/src/billing/subscription-sync.service.ts` | service | event-driven (idempotent upsert) | `backend/src/characters/characters.service.ts` (Prisma-injected service, `upsert`-shaped write) | role-match |
| `backend/src/billing/payments.service.ts` | service | CRUD (idempotent create) | `backend/src/characters/characters.service.ts` | role-match |
| `backend/src/billing/mail.service.ts` | service | event-driven (best-effort side effect) | none close — see No Analog Found | no analog |
| `backend/src/billing/guards/subscription.guard.ts` | middleware (guard) | request-response | `backend/src/auth/guards/roles.guard.ts` | exact |
| `backend/prisma/schema.prisma` (add `Subscription`, `Payment` models) | model | CRUD | existing `Character`/`Book` models in same file | exact |
| `backend/prisma/migrations/0_init/` + new migration | migration | batch (one-off) | none — first migration in repo, see No Analog Found | no analog |
| `backend/src/main.ts` (add `rawBody: true`) | config | — | current 6-line file itself (only prior bootstrap) | exact (self) |
| `backend/src/app.module.ts` (register `BillingModule`) | config | — | existing module registration list | exact |
| `backend/src/books/books.controller.ts` (add `@UseGuards(SubscriptionGuard)` on `create`) | controller (modify) | request-response | itself (existing file) | exact |
| `backend/src/generation/generation.controller.ts` (add `@UseGuards(SubscriptionGuard)` on `stream`) | controller (modify) | streaming | itself (existing file) | exact |
| `frontend/src/app/(app)/billing/page.tsx` | component (page) | request-response (fetch + render) | `frontend/src/app/(app)/settings/page.tsx` | exact |
| `frontend/src/app/(app)/billing/billing.css` | config (styles) | — | `frontend/src/app/(app)/stories/story.css` (page-scoped CSS import pattern) | role-match |
| `frontend/src/app/(app)/layout.tsx` (sidebar item, mobile nav, topbar badge) | provider/shell (modify) | request-response | itself (existing file) | exact |
| `frontend/src/app/page.tsx` (`#pricing` single card + checkout handler) | component (modify) | request-response | itself (existing file, `handleSubscribeClick` is new) | exact (self) + `frontend/src/app/(app)/create/page.tsx` (submit-with-loading-state idiom) |
| `frontend/src/lib/sse.ts` (typed `SseError` with `status`/`code`) | utility (modify) | streaming | itself (existing file) | exact |
| `frontend/src/app/(app)/create/page.tsx` (blocked-generation state on 402) | component (modify) | request-response | itself (existing file, `.empty` block already used for no-characters case) | exact |
| `frontend/src/app/(app)/stories/[id]/page.tsx` (blocked-generation state on 402 stream error) | component (modify) | streaming | itself (existing file) | exact |
| `backend/src/billing/*.spec.ts`, `backend/test/billing.e2e-spec.ts` | test | — | `backend/src/app.controller.spec.ts`, `backend/test/app.e2e-spec.ts` | role-match (thin, see No Analog Found note) |

## Pattern Assignments

### `backend/src/billing/billing.module.ts` (module)

**Analog:** `backend/src/characters/characters.module.ts` (full file, 11 lines)

```typescript
import { Module } from '@nestjs/common';
import { CharactersService } from './characters.service';
import { CharactersController } from './characters.controller';

@Module({
  controllers: [CharactersController],
  providers: [CharactersService],
  exports: [CharactersService],
})
export class CharactersModule {}
```
Copy this triad shape exactly: `BillingModule` registers `BillingController` + all billing services (`BillingService`, `SubscriptionSyncService`, `PaymentsService`, `MailService`) as `providers`, and does **not** need to import `PrismaModule` explicitly (it's global — see Shared Patterns). No `exports` needed unless another module (e.g. a future `GET /billing/subscription` consumer) needs `SubscriptionSyncService` injected elsewhere — none does in this phase.

### `backend/src/billing/billing.controller.ts` (controller, request-response + webhook)

**Analog A — CRUD route shape:** `backend/src/characters/characters.controller.ts` (full file, 58 lines, shown above in codebase reads)
**Analog B — guard-application shape for a shared route prefix:** `backend/src/generation/generation.controller.ts` (full file, 20 lines)

Imports pattern (from `characters.controller.ts` lines 1-18):
```typescript
import { Controller, Get, Post, Patch, Delete, Param, Body, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CharactersService } from './characters.service';
```

Auth pattern — `req.user` extraction (lines 26-29):
```typescript
findAll(@Req() req: Request) {
  const user = req.user as { id: string };
  return this.charactersService.findAll(user.id);
}
```

**Critical deviation from both analogs (per RESEARCH.md Pattern 1):** neither `CharactersController` nor `GenerationController` mixes guarded and unguarded routes — both apply `@UseGuards(JwtAuthGuard)` at the class level. `BillingController` cannot do this because `POST /billing/webhook` must NOT sit behind `JwtAuthGuard` (Stripe sends no bearer token). Apply `@UseGuards(JwtAuthGuard)` **per-route** on `checkout`, `portal`, `subscription`, `payments` only, leaving `webhook` bare — this breaks from the class-level convention deliberately; note it in the plan so a reviewer doesn't "fix" it back to class-level.

Webhook raw-body signature (new, no in-repo analog — RESEARCH.md Pattern 1, MEDIUM confidence):
```typescript
import { RawBodyRequest } from '@nestjs/common';
@Post('webhook')
async webhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature: string) {
  return this.billingService.handleWebhook(req.rawBody, signature);
}
```

### `backend/src/billing/billing.service.ts` (service, CRUD + external API)

**Analog:** `backend/src/characters/characters.service.ts` (full file, 97 lines)

Imports + constructor injection pattern (lines 1-29):
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { AiService } from '../ai/ai.service';

@Injectable()
export class CharactersService {
  constructor(
    private prisma: PrismaService,
    private s3: S3Service,
    private ai: AiService,
  ) {}
```
Apply the same shape to `BillingService`: `constructor(private prisma: PrismaService, private config: ConfigService) {}` plus an injected Stripe client (see Shared Patterns — Stripe client provider).

Not-found error pattern (lines 39-45), reusable for "no subscription row" lookups:
```typescript
async findOne(id: string, userId: string) {
  const character = await this.prisma.character.findFirst({ where: { id, userId } });
  if (!character) throw new NotFoundException('Character not found');
  return this.withPortraitUrl(character);
}
```
DTO convention (lines 7-13) — plain exported interfaces, no class-validator decorators, no global `ValidationPipe` in this codebase:
```typescript
export interface CreateCharacterDto {
  name: string;
  personality: string;
  ...
}
```

### `backend/src/billing/subscription-sync.service.ts` (service, event-driven idempotent upsert)

**Analog:** `backend/src/characters/characters.service.ts` — same constructor-injection + Prisma-write shape as above; no existing service in this codebase does an `upsert`, so the exact `prisma.subscription.upsert({...})` call shape is new (see RESEARCH.md Pattern 2 for the full example — reproduced there with the Basil `sub.items.data[0].current_period_end` fix already applied). Follow `CharactersService`'s error-handling convention (throw `NotFoundException`/let Prisma errors propagate; no service in this codebase wraps Prisma calls in generic try/catch).

### `backend/src/billing/payments.service.ts` (service, CRUD idempotent create)

**Analog:** `backend/src/characters/characters.service.ts` `create()` (lines 47-61) for the "external call, then persist" shape — but payments recording has no external call, so it's closer to a plain `prisma.payment.create()`. The idempotency-via-P2002-catch pattern has **no analog anywhere in this codebase** (no existing service catches Prisma unique-constraint violations) — this is genuinely new code; RESEARCH.md's `recordPayment()` example is the closest available reference:
```typescript
try {
  await this.prisma.payment.create({ data: { ... } });
} catch (e) {
  if (e.code === 'P2002') return; // already recorded — webhook retry, ignore
  throw e;
}
```

### `backend/src/billing/guards/subscription.guard.ts` (middleware, request-response)

**Analog:** `backend/src/auth/guards/roles.guard.ts` (full file, 21 lines, shown above)
```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(), context.getClass(),
    ]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user?.role);
  }
}
```
`SubscriptionGuard` copies the `CanActivate` + `context.switchToHttp().getRequest()` shape but does **not** use `Reflector`/`SetMetadata` (D-14 hard-codes it to exactly two routes via `@UseGuards`, not a decorator-driven allowlist). It becomes `async canActivate` (RolesGuard is sync; this guard needs a Prisma read):
```typescript
@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest();
    if (user?.role === 'ADMIN') return true; // D-17
    const subscription = await this.prisma.subscription.findUnique({ where: { userId: user.id } });
    if (subscription?.status === 'active') return true;
    throw new HttpException({ code: 'SUBSCRIPTION_REQUIRED', message: '...' }, HttpStatus.PAYMENT_REQUIRED);
  }
}
```
**JWT payload shape it can rely on** — `backend/src/auth/strategies/jwt.strategy.ts:16-18`:
```typescript
validate(payload: { sub: string; email: string; role: string }) {
  return { id: payload.sub, email: payload.email, role: payload.role };
}
```

**Application site — method-level, not class-level** (deviates from every existing controller's class-level `@UseGuards(JwtAuthGuard)`):
```typescript
// backend/src/books/books.controller.ts:33-37
@Post()
@UseGuards(SubscriptionGuard)
create(@Req() req: Request, @Body() body: CreateBookDto) { ... }

// backend/src/generation/generation.controller.ts:11-19
@Get(':id/stream')
@UseGuards(SubscriptionGuard)
async stream(@Param('id') id: string, @Req() req: Request, @Res() res: Response) { ... }
```

### `backend/prisma/schema.prisma` (add `Subscription`, `Payment` models)

**Analog:** the existing `Character` model (lines 25-40) for the `userId` FK + `onDelete: Cascade` relation shape, and `Book`'s `enum BookStatus` (lines 115-120) for the enum-vs-string decision precedent — though RESEARCH.md recommends a raw `String` for `Subscription.status` (see Open Question 2), breaking from this precedent deliberately.

```prisma
model Character {
  id          String   @id @default(uuid())
  ...
  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```
Apply the same `@id @default(uuid())` + `userId`/`user` relation + `createdAt`/`updatedAt` (`@default(now())` / `@updatedAt`) convention to both new models. `Subscription.userId` should be `@unique` (one subscription per user, per UI-SPEC's "E1 status card, zero-one-many: dismissed — cardinality axis doesn't exist"). `Payment.stripeInvoiceId` needs `@unique` (it doubles as the idempotency key per RESEARCH.md's Don't Hand-Roll table).

### `backend/src/main.ts` (add `rawBody: true`)

**Current file (self, full — this is the analog, being modified in place):**
```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.FRONTEND_URL, credentials: true });
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```
Change only `NestFactory.create(AppModule)` → `NestFactory.create(AppModule, { rawBody: true })`. Nothing else in this 9-line file changes — this is the phase's only global-bootstrap edit (per CONTEXT.md Integration Points).

### `frontend/src/app/(app)/billing/page.tsx` (component, request-response)

**Analog:** `frontend/src/app/(app)/settings/page.tsx` (full file, 104 lines, shown above)

Reuse verbatim:
- Auth-guard-on-mount pattern (lines 31-44): `if (!getTokens()) { router.replace('/login'); return; }` then `fetchWithAuth('/auth/me')...` — `/billing` swaps the fetch target to `/billing/subscription` (+ `/billing/payments`), same `clearTokens()`/redirect-on-401 branch.
- Outer container: `<div className="wrap-narrow stack"><h1 className="t-h2">Billing</h1>...`
- Loading skeleton idiom (lines 53-63): `.skel` blocks inside `.card.card--pad-lg` while data is `null`.
- `.field` + `.label` + `.t-body` triple for a labeled value (lines 80-89), reused for the Status field.
- Button-with-loading-state idiom is **not** in `settings/page.tsx` (its only button is logout, no loading class) — pull that from `create/page.tsx` instead (see below).

UI-SPEC.md already contains the full target JSX for this page (lines 269-345 of the UI-SPEC) — treat that as the authoritative markup, with `/settings`'s data-fetch/skeleton/error idiom supplying the *behavioral* pattern around it.

### `frontend/src/app/(app)/billing/billing.css` (page-scoped styles)

**Analog:** `frontend/src/app/(app)/stories/story.css` — page-scoped CSS file imported directly by its `page.tsx`, containing only layout rules, no token redeclaration (same convention `shell.css`/`builder.css` follow). UI-SPEC.md already provides the exact CSS to write (lines 349-358 of UI-SPEC: `.pay-table`, `.pay-table-wrap`).

### `frontend/src/app/(app)/layout.tsx` (modify — sidebar item, mobile nav, topbar badge)

**Analog:** itself (full file, 209 lines, shown above) — this is a targeted, additive edit, not a new-file pattern.

Sidebar `NAV_LINKS` array (lines 86-91) — insert one entry before `Settings`:
```typescript
const NAV_LINKS = [
  { href: '/stories', label: 'My Books', icon: <IconBook /> },
  { href: '/create', label: 'Create New Book', icon: <IconPlus /> },
  { href: '/characters', label: 'My Characters', icon: <IconPeople /> },
  { href: '/billing', label: 'Billing', icon: <IconCard /> },   // NEW
  { href: '/settings', label: 'Settings', icon: <IconGear /> },
];
```
New `IconCard` function follows the exact shape of `IconGear`/`IconBook` (lines 49-84): `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">...</svg>`.

Mobile nav (lines 180-205) — insert a `Billing` link between the FAB and `Settings`, same `Link`+`isActive`+`aria-current` shape as the existing `Books`/`Characters`/`Settings` entries.

Data fetch (lines 99-121) — the existing `Promise.all` is currently a single `fetchWithAuth('/auth/me')`; extend it to `Promise.all([fetchWithAuth('/auth/me'), fetchWithAuth('/billing/subscription')])` so the topbar badge has no separate loading flash, per UI-SPEC's E5 loading spec.

Topbar badge insertion point (lines 166-170, `.topbar-right`, before `.avatar`):
```tsx
<div className="topbar-right">
  {isActive && <span className="badge badge--tier hide-mobile">Subscribed</span>}  {/* NEW */}
  <div className="avatar" ...>{...}</div>
</div>
```

### `frontend/src/app/page.tsx` (modify — `#pricing` + checkout handler)

**Analog for the submit-with-loading-state idiom:** `frontend/src/app/(app)/create/page.tsx` `submit()` (lines 100-124):
```typescript
async function submit(e: React.FormEvent) {
  e.preventDefault();
  ...
  setSubmitting(true);
  setError(null);
  const res = await fetchWithAuth('/books', { method: 'POST', body: JSON.stringify({...}) });
  if (res.ok) {
    const book = await res.json();
    router.push(`/stories/${book.id}`);
  } else {
    setError('Failed to create story');
    setSubmitting(false);
  }
}
```
`handleSubscribeClick` in UI-SPEC.md (lines 436-451) follows the identical `fetchWithAuth` → `res.ok` branch → set-loading-false-on-failure shape, just redirecting to `res.json().url` instead of a Next.js route. The `error && <p className="error-text">{error}</p>` pattern (create/page.tsx line 290) is the exact analog for the "checkout request fails" error state UI-SPEC specifies for E7.

Full target markup for the single pricing card is already fixed in UI-SPEC.md lines 408-426 — treat as authoritative.

### `frontend/src/lib/sse.ts` (modify — typed error with status/code)

**Analog:** itself (full file, 58 lines, shown above). The only change is at lines 20-22:
```typescript
if (!res.ok || !res.body) {
  throw new Error(`SSE failed: ${res.status}`);
}
```
must become a typed error carrying `status` (and ideally `code` parsed from the response body) so callers can distinguish a 402 from any other stream failure, per UI-SPEC Implementation Note 1. Everything else in the file (the async generator, `parseBlock`, buffer handling) is untouched.

### `frontend/src/app/(app)/create/page.tsx` and `.../stories/[id]/page.tsx` (modify — blocked-generation state)

**Analog for the `.empty` block idiom:** `create/page.tsx` lines 136-142 (the existing "no characters yet" empty state):
```tsx
<div className="empty">
  <p className="t-body-lg muted">You don&apos;t have any characters yet.</p>
  <Link className="btn btn--lg" href="/characters/new" style={{ marginTop: 'var(--s4)' }}>
    <span aria-hidden="true">＋</span> Create a character
  </Link>
</div>
```
The blocked-generation markup in UI-SPEC.md (lines 379-386) reuses this exact `.empty` + heading + body + `.btn.btn--lg` `Link` shape. On `/create`, swap this in for the whole `<form>` when `res.ok === false` and the parsed body has `code === 'SUBSCRIPTION_REQUIRED'` (extends the existing `submit()` error branch, lines 117-123, with a body-parsing check before falling back to the current generic `setError('Failed to create story')`). On `/stories/[id]`, the equivalent branch sits in the `streamSse` `catch` block (visible at line ~77 of that file) — check the new typed `SseError.code` there instead of `res.status` directly (see `sse.ts` above), and render the `.empty` block in place of the whole page body instead of setting the existing generic `error` state.

## Shared Patterns

### JwtAuthGuard / class-level guard convention
**Source:** `backend/src/characters/characters.controller.ts:20-21`, `backend/src/books/books.controller.ts:16-17`
**Apply to:** every billing route except `POST /billing/webhook`
```typescript
@Controller('billing')
export class BillingController {
  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  checkout(...) { ... }
  // webhook stays unguarded — see billing.controller.ts pattern above
}
```

### `req.user` extraction
**Source:** every existing controller (`characters.controller.ts`, `books.controller.ts`, `generation.controller.ts`), identical one-liner each time:
```typescript
const user = req.user as { id: string };
```
**Apply to:** every guarded billing route needing the caller's id.

### ConfigService.getOrThrow for required secrets
**Source:** `backend/src/auth/strategies/jwt.strategy.ts:12`
```typescript
secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
```
**Apply to:** `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` in `billing.service.ts`/`billing.controller.ts`. **Deliberate exception:** `RESEND_API_KEY` in `mail.service.ts` uses `configService.get` (not `getOrThrow`) — D-24 requires it to be optional (see RESEARCH.md Assumption A6).

### PrismaService injection (global module)
**Source:** every service in the codebase, e.g. `characters.service.ts:26`, `books.service.ts` — `PrismaModule` is global per `app.module.ts`, so no service imports it explicitly, just injects `PrismaService` via constructor.
**Apply to:** all new billing services.

### Plain-interface DTOs, no global ValidationPipe
**Source:** `backend/src/characters/characters.service.ts:7-13` (`CreateCharacterDto`), `backend/src/books/books.service.ts` (`CreateBookDto`)
**Apply to:** any request-body-shaped input in billing (there is minimal body input — checkout/portal take no body per Security Domain notes; this pattern mainly matters if a DTO is needed for webhook-derived data shaping).

### Client-side auth-guard-on-mount (frontend)
**Source:** `frontend/src/app/(app)/settings/page.tsx:31-44`, `frontend/src/app/(app)/layout.tsx:99-121`, `frontend/src/app/(app)/create/page.tsx:77-98` — identical three-step shape everywhere: check `getTokens()` → redirect to `/login` if absent → `fetchWithAuth(...)` → `clearTokens()` + redirect on non-ok.
**Apply to:** `/billing/page.tsx`.

### fetchWithAuth for all billing HTTP calls
**Source:** `frontend/src/lib/auth.ts:21-32` (full function, shown above)
**Apply to:** every billing frontend call — `GET /billing/subscription`, `GET /billing/payments`, `POST /billing/checkout`, `POST /billing/portal`. No new HTTP plumbing needed.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `backend/src/billing/mail.service.ts` | service | event-driven, best-effort | No existing service in this codebase wraps an optional external provider with a credential-presence branch and a logging fallback — email is entirely new to the app. Use RESEARCH.md's `MailService` example (Code Examples § Mail service with credential-free fallback) as the primary reference instead of an in-repo analog. |
| `backend/prisma/migrations/0_init/` + `..._add_subscription_and_payment/` | migration | batch | `prisma/migrations/` does not exist yet (D-20) — this is the first tracked migration in the repo; there is no in-repo prior migration to pattern-match. Follow RESEARCH.md's verified baseline command sequence (§ Prisma baseline command sequence) exactly. |
| `backend/src/billing/*.spec.ts`, `backend/test/billing.e2e-spec.ts` | test | — | `backend/src/app.controller.spec.ts` and `backend/test/app.e2e-spec.ts` are the *only* existing test files in the repo, and both are the Nest-generated boilerplate for the default `AppController` — neither exercises a guard, a service with mocked dependencies, or a webhook. There is no in-repo precedent for Prisma-mocking, Stripe-SDK-mocking, or signature-header-construction in tests. Use RESEARCH.md's Code Examples (Jest unit mocking via DI-token override, e2e `generateTestHeaderString` pattern) as the primary reference; flag in the plan that this wave establishes the repo's first real test-mocking convention, not just new test files in an existing style. |

## Metadata

**Analog search scope:** `backend/src/{characters,generation,books,auth,prisma}/`, `backend/prisma/schema.prisma`, `backend/src/main.ts`, `frontend/src/app/(app)/{settings,layout.tsx,create,stories}`, `frontend/src/lib/{auth.ts,sse.ts}`, `frontend/src/app/page.tsx`, `backend/src/app.controller.spec.ts`, `backend/test/app.e2e-spec.ts`
**Files scanned:** 20 read in full (no file exceeded 300 lines; no offset/limit reads were needed)
**Pattern extraction date:** 2026-08-13
