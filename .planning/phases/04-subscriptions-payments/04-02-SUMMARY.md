---
phase: 04-subscriptions-payments
plan: 02
status: complete-pending-setup
completed: 2026-09-18
---

# Plan 04-02 Summary — Stripe tracer: checkout → webhook → subscription

## What was built

- `BillingModule` registered in `AppModule`, with `stripeProvider` (`STRIPE_CLIENT` DI token), `BillingService`, `SubscriptionSyncService`.
- `main.ts` bootstraps with `{ rawBody: true }` — the only global change.
- `SubscriptionSyncService.upsertFromStripeSubscription` is the single write path; both the webhook dispatch and the checkout return-sync go through it.
- `BillingController` with `POST /billing/checkout`, `POST /billing/webhook` (unguarded, signature-verified), `GET /billing/subscription?session_id=`.
- Fixtures `backend/test/fixtures/stripe-events.ts`; specs `subscription-sync.service.spec.ts`, `billing.service.spec.ts`, `test/billing.e2e-spec.ts`.

## Task 1 (blocking human checkpoint) — NOT DONE

The Stripe test-Dashboard setup is outstanding and is the product owner's to do:

1. Product `StoryCraft Plan` with one Price: **$5.00 USD, recurring monthly** (D-21) → `price_...`
2. Settings → Billing → Customer portal: activate a configuration with cancellation and payment-method update (needed by plan 04-04's `POST /billing/portal`).
3. `stripe listen --forward-to localhost:3005/billing/webhook` → the `whsec_...` printed **at startup**.
4. `backend/.env` currently has `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`; it still needs `STRIPE_PRICE_ID` and `STRIPE_WEBHOOK_SECRET`.

Task 2's precondition (boot the app and confirm no `getOrThrow` error) therefore has **not** been executed. Everything else was verified without credentials: the e2e spec sets test values on `process.env` before the module compiles and keeps a real `Stripe.webhooks` object, so `constructEvent` performs genuine HMAC verification with no network call.

## Flagged assumptions — both resolved

- **A1 `rawBody: true` on `@nestjs/core@11` + Express (MEDIUM).** Confirmed. The signature e2e test — the plan's named falsifier — passed on the first run. No hand-ordered body-parser stack was needed.
- **A4 `generateTestHeaderString` parameter shape (LOW).** Read from `node_modules/stripe/cjs/Webhooks.d.ts` before writing the helper: it takes a single options object, `{ payload, secret, timestamp?, scheme?, signature?, cryptoProvider? }`.
- **RESEARCH Pitfall 1 verified against the SDK, not from memory.** A throwaway `tsc` probe confirmed `current_period_end` exists on `Stripe.SubscriptionItem` and does **not** exist on `Stripe.Subscription` in `stripe@22.6.2`. Reading it from the item is mandatory, not stylistic.

## Deviations

- `upsertFromStripeSubscription` was made `async`. It throws on an empty `items.data`, and as a sync method that throw escaped before a promise existed, so callers had two different failure paths. Async gives one.
- The return-sync try/catch sits in the controller handler (where the plan puts it: "the existing `GET /billing/subscription` handler") rather than in the service. `ForbiddenException` is rethrown; everything else is logged and swallowed per D-12.
- `BillingModule` exports nothing — no other module consumes its services (the guard in 04-03 uses the global `PrismaService`).

## Verification

| Check | Result |
|---|---|
| `npm run build` | pass |
| `npx jest subscription-sync.service --ci` | 7 tests pass |
| `npx jest billing.service --ci` | 8 tests pass |
| `npm run test:e2e -- billing` | 10 tests pass |
| Manual Stripe CLI smoke | **not run** — blocked on Task 1 |

One acceptance criterion is a false positive: `grep -c 'subscription.delete'` returns 1 because the required event-type literal `'customer.subscription.deleted'` contains that substring. The criterion's actual intent holds — `grep -c 'prisma.subscription.delete'` returns 0.
