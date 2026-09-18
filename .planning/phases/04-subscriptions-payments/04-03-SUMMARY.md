---
phase: 04-subscriptions-payments
plan: 03
status: complete
completed: 2026-09-18
---

# Plan 04-03 Summary — Generation gated behind an active subscription

## What was built

- `SubscriptionGuard` (`backend/src/billing/guards/subscription.guard.ts`): request-time `prisma.subscription.findUnique`, `ADMIN` bypass from the JWT role claim with no database read, `UnauthorizedException` when `req.user.id` is missing, and `HttpException({ code: 'SUBSCRIPTION_REQUIRED' }, 402)` otherwise. No metadata lookup, no writes, no `currentPeriodEnd` comparison — status alone decides.
- Applied method-level to `POST /books` and `GET /books/:id/stream` only. Class-level `JwtAuthGuard` untouched in both controllers.
- `subscription.guard.spec.ts` (10 cases) and `test/books-gating.e2e-spec.ts` (9 cases).

## Verification

| Check | Result |
|---|---|
| `npx jest subscription.guard --ci` | 10 tests pass (criterion asked for ≥6) |
| `npm run test:e2e -- books-gating` | 9 tests pass |
| `npm test` | 26 tests, 4 suites, pass |
| `npm run test:e2e` | 20 tests, 3 suites, pass |
| `SubscriptionGuard` count in each controller | 2 / 2 |
| Class-level leak check | 0 / 0 |
| `Reflector`, guard writes, `currentPeriodEnd` in guard | 0 / 0 / 0 |

D-15 is now locked by test: `GET /books`, `GET /books/:id`, `GET /characters`, `GET /story-types`, and `DELETE /books/:id` all answer 200 for a user with no subscription.

## Out-of-plan fix (required to make the suite green)

`npm run test:e2e` crashed the Node process with `ERR_UNHANDLED_ERROR: Connection is closed.` **This was pre-existing** — the untouched `app.e2e-spec.ts` reproduces it alone, at HEAD, without any Phase 4 file. BullMQ's `Worker` is an `EventEmitter`, and `IllustrationProcessor` listened for no `'error'` event, so the worker's Redis connection closing during shutdown took the process down.

Added an `@OnWorkerEvent('error')` handler to `IllustrationProcessor` that logs. Committed separately as `fix(generation): handle BullMQ worker error event to stop process crash`. Without it plan 04-03's own acceptance criterion (`npm run test:e2e` exits 0) was unreachable.

## Bug found in plan 04-02's spec while running the full suite

`test/billing.e2e-spec.ts` asserted `prisma.subscription.count()` globally. Once `books-gating.e2e-spec.ts` ran in parallel against the same database and created its own subscription row, two assertions failed. Both counts are now scoped to the spec's own fixture users.

## Known residual

T-04-05 stands as recorded in the plan: a future generation route added without `@UseGuards(SubscriptionGuard)` breaks no test. The two spend sites that exist today are both gated and asserted.
