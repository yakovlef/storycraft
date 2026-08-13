# Phase 4: Subscriptions & Payments - Research

**Researched:** 2026-08-13
**Domain:** Stripe subscriptions (test mode), NestJS webhook handling, Prisma migration baselining, transactional email
**Confidence:** MEDIUM — core Stripe API facts and the Prisma baseline workflow are CITED against official docs and verified against the installed CLI; several integration-glue patterns (idempotency shape, Jest mocking style, Resend-in-Nest wiring) are LOW-confidence community patterns with no single canonical source and are marked accordingly.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** `#pricing` collapses to **one card** for the single real plan, with feature bullets derived from what the product actually does. Never ship a plan card that promises an unbuilt feature.
- **D-02 (amended by D-21):** One plan, **$5/month**, recurring, USD.
- **D-03:** Product + Price are created **by hand in the Stripe test Dashboard**; the backend reads `STRIPE_PRICE_ID` from `.env`. No plan table, no seeding script.
- **D-04:** Plan card copy states only what exists: unlimited story generation, AI illustrations, reusable characters. Wording is Claude's discretion.
- **D-05:** Landing `#pricing` CTA → real checkout. Amends Phase 3.1's D-10. A signed-out visitor still passes through Google auth before checkout (checkout needs a `userId`).
- **D-06:** New `/billing` page in the authenticated shell: subscription status + subscribe/manage button.
- **D-07:** Sidebar gains a fifth item, `Billing` → `/billing`. Amends Phase 3.1's D-03/D-04.
- **D-08:** Shell's plan badge returns, driven by real subscription status. The `usage-card` stays out — plan is unlimited, nothing to count.
- **D-09:** Blocked generation shows an in-app state with a CTA to `/billing` (hard block).
- **D-10:** The webhook-vs-redirect race is real and must be closed in code.
- **D-11:** Closed by synchronising on return: success URL carries `{CHECKOUT_SESSION_ID}`; backend retrieves that session from Stripe and upserts the subscription through **the same code path the webhook uses**.
- **D-12:** The webhook stays the **source of truth** for the lifecycle (renewals, cancellations, payment failures). Return-sync is a read-through, must be idempotent against the webhook arriving after it.
- **D-13:** Success URL → `/billing` ("active until {date}"). Cancel URL → `/billing`, silently, no error state.
- **D-14:** `SubscriptionGuard` on exactly two endpoints: `POST /books` and `GET /books/:id/stream`.
- **D-15:** Reading is never gated — `GET /books`, `GET /books/:id`, all of `/characters` stay open forever.
- **D-16:** Guard checks subscription state **at request time**, not at book-creation time. No "paid for" flag on `Book`.
- **D-17:** `Role.ADMIN` passes the guard without a subscription. Rejected: a `BILLING_ENABLED` env flag.
- **D-18:** Stripe Customer Portal via `POST /billing/portal` → redirect. No bespoke cancel endpoint, no invoice UI.
- **D-19:** `Subscription` model linked to `User`, holding Stripe customer + subscription identifiers, status, price id, current period end. Field list is Claude's discretion.
- **D-20:** **Prisma migrations start here.** No `prisma/migrations/` exists. Must baseline the current schema before adding the `Subscription` migration; must not assume prod DB is safe to reset.
- **D-21:** Plan price is **$5/month**, not $12. Stripe test Price, landing card, and any copy naming a figure must all read $5.
- **D-22:** **Payment history is in scope.** A `Payment` row is persisted for every Stripe invoice event and rendered as a table on `/billing`. Rejected: reading `stripe.invoices.list` live on every page view.
- **D-23:** **Transactional email is in scope.** Provider is **Resend**. Exactly one email ships: the payment receipt, sent on `invoice.paid`. Activation, cancellation, dunning stay deferred.
- **D-24:** Mail service needs a **credential-free fallback**: with no `RESEND_API_KEY` it logs the rendered email instead of sending. A mail failure must never fail a webhook, which always returns 200.
- **D-25:** Stripe does not send customer emails from a sandbox — our own sender is the only way to verify D-23 in test mode.

**Pinned API facts (must not be contradicted):**
- `subscription.current_period_end` was removed in API version Basil (2025-03-31); the period lives on `subscription.items.data[0].current_period_end`.
- `invoice.subscription` is deprecated → `invoice.parent.subscription_details.subscription`, guarded by `invoice.parent.type === 'subscription_details'`.
- Signature verification needs the unparsed request body; the webhook route must bypass the JSON body parser.

### Claude's Discretion

- HTTP status for the gate rejection (402 vs 403) and the error body shape the frontend keys on.
- `Subscription` field list, and whether status is a Prisma enum or a mirrored Stripe string.
- How `stripeCustomerId` is attached to a `User` (field on `User` vs on `Subscription`), and when the Customer is created (first checkout vs first login).
- Webhook idempotency mechanism and the exact event set beyond the three named in D-12.
- `rawBody` wiring in `main.ts` — must not sit behind `JwtAuthGuard`.
- Plan card feature wording (D-04).
- Whether `/billing` reuses the `/settings` page skeleton from Phase 3.1.

### Deferred Ideas (OUT OF SCOPE)

- Usage quotas / free tier / per-book pricing.
- Gift / one-off purchases (Stripe payment mode ≠ subscription mode; needs Phase 6 share links).
- Print-ready PDFs (Phase 8), multi-character books (no phase), page regeneration (Phase 7), gift links (Phase 6) returning to the plan card.
- Live-mode Stripe — real keys, webhook registration on the prod server, tax/VAT.
- Dunning / activation / cancellation emails — only the payment receipt ships this phase.
- Fixing `INTEGRATIONS.md`'s false migrations claim (docs-only, not phase work).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| REQ-SUBSCRIPTION | A Prisma `Subscription` entity persists plan, status, and period dates, linked to a `User`; state is stored and queryable. | Data Model section (`Subscription` field list), Prisma baseline procedure (Common Pitfalls / Architecture Patterns), `GET /billing/subscription` shape. |
| REQ-PAYMENTS | Stripe test-mode checkout + webhook handling that creates/updates subscription state on payment events. | Standard Stack (stripe SDK), rawBody wiring, minimum webhook event set, checkout↔webhook idempotency pattern, return-sync pattern, Customer Portal, Payment history model, Resend receipt email. |
| REQ-ACCESS-GATING | Gate `POST /books` and `GET /books/:id/stream` behind an active subscription. | `SubscriptionGuard` pattern (mirrors `RolesGuard`), gate HTTP status recommendation, Role.ADMIN bypass using the existing JWT payload. |
</phase_requirements>

## Summary

This phase bolts a conventional Stripe Checkout + webhook integration onto a NestJS 11 / Prisma 6 backend that has never had a `prisma/migrations/` directory and a Next.js 16 frontend with no server session. Three mechanically distinct pieces of work carry almost all the risk, and none of them are Stripe-specific difficulty — they are all "make this codebase's existing conventions bend around a new constraint":

1. **The Prisma migration baseline.** `db push` has always managed this schema. Before the `Subscription`/`Payment` tables can ship as a tracked migration, the current schema must be recorded as an already-applied "0" migration (`prisma migrate diff --from-empty --to-schema-datamodel ... --script` → `prisma migrate resolve --applied 0_init`), verified in this session against the installed `prisma@6.19.3` CLI's own `--help` output. Skipping this, or reaching for `prisma migrate reset`, is a straight path to dropping the production database.
2. **The rawBody / signature-verification boundary.** `main.ts` is a two-line bootstrap today (`NestFactory.create(AppModule)` + CORS). Stripe's `constructEvent()` needs the exact, unmodified byte string of the webhook POST body; NestJS's `rawBody: true` bootstrap option (available for both HTTP adapters) preserves this alongside the normal parsed `req.body` used by every other route, so the fix is additive, not a body-parser teardown.
3. **The webhook/return-sync race**, closed by making both paths call one idempotent upsert function keyed off Stripe's own identifiers (`stripeSubscriptionId`, `stripeInvoiceId`), so whichever of {redirect-triggered read-through, async webhook} arrives first "wins" and the second is a no-op.

Everything else — the `SubscriptionGuard`, the `Payment` history table, the Resend receipt with its credential-free fallback — is small, additive NestJS module code that follows patterns already established in this codebase (`RolesGuard`, `ConfigService.getOrThrow`, thin controllers/fat services).

**Primary recommendation:** Ship one `BillingModule` (`checkout`, `webhook`, `portal`, `subscription` status, `payments` history), one `SubscriptionGuard` applied method-level to the two gated routes, a `Subscription` + `Payment` Prisma model pair with `stripeSubscriptionId` / `stripeInvoiceId` unique constraints doing double duty as the idempotency mechanism, and a `MailService` wrapping `resend` behind a `RESEND_API_KEY`-presence check.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Checkout session creation | API / Backend | Browser | Backend holds the Stripe secret key and `STRIPE_PRICE_ID`; browser only receives a redirect `url` and navigates to Stripe's hosted page. |
| Card capture / payment collection | External (Stripe-hosted Checkout) | Browser | Card data never touches this app's frontend or backend — Stripe Checkout is a hosted page. Keeps the app out of PCI scope. |
| Webhook receipt & subscription state sync | API / Backend | Database | Signature verification and event processing are inherently server-side; the DB is where the resulting state lands. |
| Checkout-return sync (`{CHECKOUT_SESSION_ID}` read-through) | API / Backend | — | Must share the exact upsert code path the webhook uses (D-11) — this is backend logic, not a frontend polling loop. |
| Subscription/payment persistence | Database | API / Backend | Prisma models are the source of truth queried by the guard and the `/billing` page. |
| Access gating (`SubscriptionGuard`) | API / Backend | — | Enforced server-side at request time (D-16); any client-side gating is UX only, never a trust boundary. |
| Billing UI (plan card, `/billing`, sidebar item, plan badge) | Browser (Next.js client components) | — | Frontend auth is client-side `localStorage`; there is no server session (per `ARCHITECTURE.md`), so every billing page is a client component fetching through `fetchWithAuth`. |
| Customer Portal management (cancel, card update) | API / Backend | Browser | Backend creates the portal session (needs the Stripe secret key); browser is redirected to Stripe's hosted portal. |
| Payment receipt email | API / Backend | — | Triggered synchronously inside the `invoice.paid` webhook handler; must never block or fail the webhook's 200 response (D-24). |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `stripe` | 22.5.0 [VERIFIED: npm registry, `npm view stripe version`, 2026-08-13] | Official Stripe Node SDK — Checkout Sessions, webhook signature verification, Billing Portal, Customer/Invoice retrieval | The only supported way to call the Stripe API from Node; hand-rolling HTTP calls or HMAC verification is explicitly a Don't-Hand-Roll item below. |
| `resend` | 6.19.0 [VERIFIED: npm registry, `npm view resend version`, 2026-08-13] | Transactional email — the payment receipt (D-23) | Owner-decided provider (D-23); official SDK exposes a single `resend.emails.send()` call, matching the "exactly one email" scope. |

### Supporting

None. No queue, cache, or storage library is needed for this phase — email send is synchronous-with-fallback (D-24), not queued, and payment history reads from Postgres directly (D-22 explicitly rejects live-proxying `stripe.invoices.list`).

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Stripe Checkout (hosted page) | Stripe Elements / custom card form + PaymentIntents | Elements keeps card capture in-app but pulls the app into PCI SAQ A-EP scope and duplicates UI Stripe already hosts for free; the phase's own success criteria say "complete a Stripe test-mode **checkout**," which is Checkout-flow language. Rejected. |
| Resend | `nodemailer` + SMTP (e.g. Gmail/Sendgrid SMTP relay) | Owner already decided Resend (D-23); nodemailer would need its own credential handling and doesn't have Resend's fallback-friendly single-call API. Not applicable — locked decision. |
| DB unique constraint for idempotency | A dedicated idempotency library / Redis SETNX lock | This app already has Postgres in every request path and BullMQ/Redis reserved for illustration jobs; adding a second idempotency mechanism (Redis-based) for a single-instance NestJS backend is complexity the phase's minimalism rule (CLAUDE.md §2) argues against. |

**Installation:**
```bash
npm install stripe resend
```

**Version verification:** confirmed live against the npm registry in this session:
```
$ npm view stripe version   → 22.5.0
$ npm view resend version   → 6.19.0
```
Both match the versions already pinned by the orchestrator's "already-verified" facts — no drift from training-data staleness in this case.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `stripe` | npm | latest version published 2026-08-10 (3 days before this research) | 17,546,670/week | `github.com/stripe/stripe-node` | [SUS] — flagged solely on the "too-new" heuristic (release cadence of the *version*, not the package) | Flagged — planner must add `checkpoint:human-verify` before `npm install` |
| `resend` | npm | latest version published 2026-08-10 (3 days before this research) | 9,569,860/week | `github.com/resend/resend-node` | [SUS] — same "too-new" heuristic | Flagged — planner must add `checkpoint:human-verify` before `npm install` |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** `stripe`, `resend` — both flagged purely because their most recent release was published within the legitimacy checker's "too-new" window (both ecosystems ship frequent patch releases). The download counts (17.5M/wk and 9.5M/wk) and the official `stripe/*` and `resend/*` GitHub org repos are strong legitimacy signals that the automated heuristic does not weigh — this reads as a heuristic false-positive rather than a real slopsquat risk, but per the Package Legitimacy Gate protocol both stay tagged `[SUS]` and the planner must still insert a `checkpoint:human-verify` task before the `npm install stripe resend` step, so a human confirms the exact package names against `package.json` before install.

*The package **names** `stripe` and `resend` were supplied directly by the orchestrator's already-verified facts, not discovered independently via WebSearch/training data in this session — but per the provenance rule they are treated identically to any other package claim and gated the same way.*

## Architecture Patterns

### System Architecture Diagram

```text
Browser (Next.js client components)
  │
  │ 1. GET /  → #pricing CTA click
  ▼
POST /billing/checkout (JwtAuthGuard)  ──────────► Stripe Checkout Session API
  │ returns { url }                                (STRIPE_PRICE_ID from env)
  ▼
Browser redirects to Stripe-hosted Checkout page
  │ user pays with test card 4242...
  ├──────────────────────────────┐
  │ (A) immediate redirect        │ (B) async, seconds later
  ▼                                ▼
GET /billing?session_id=cs_...   POST /billing/webhook (NO JwtAuthGuard, rawBody)
  │                                │ Stripe-Signature verified via
  │                                │ stripe.webhooks.constructEvent()
  ▼                                ▼
BillingService.syncFromSession()  BillingService.handleEvent()
  (retrieves Session from Stripe)  (checkout.session.completed /
        │                           customer.subscription.updated/.deleted /
        │                           invoice.paid / invoice.payment_failed)
        └──────────────┬──────────────┘
                        ▼
         upsertSubscription() — SAME function, both paths
                        │
                        ▼
              Subscription row (Postgres, via Prisma)
                        │
        ┌───────────────┼────────────────────┐
        ▼                ▼                    ▼
Payment row on      SubscriptionGuard      GET /billing/subscription
invoice.paid         reads at request      + GET /billing/payments
(idempotent on       time on POST /books   (rendered on /billing page)
stripeInvoiceId)     and GET /stream
        │
        ▼
MailService.sendReceipt() — Resend, or console-log fallback
if RESEND_API_KEY absent — never throws into the webhook handler
```

### Recommended Project Structure

```
backend/src/billing/
├── billing.module.ts          # registers controller + services, imports PrismaModule
├── billing.controller.ts      # POST /billing/checkout, POST /billing/webhook,
│                               #   POST /billing/portal, GET /billing/subscription,
│                               #   GET /billing/payments
├── billing.service.ts         # Stripe client calls: create checkout session,
│                               #   create portal session, retrieve session (return-sync)
├── subscription-sync.service.ts # upsertSubscription() — the ONE shared code path
│                               #   used by both the webhook and return-sync (D-11/D-12)
├── mail.service.ts            # Resend wrapper + credential-free fallback (D-23/D-24)
└── guards/
    └── subscription.guard.ts  # mirrors RolesGuard; Role.ADMIN bypass (D-17)
```

### Pattern 1: rawBody wiring that does not disturb the rest of the app

**What:** Enable Nest's built-in `rawBody` application option instead of disabling/re-adding body-parser middleware by hand.
**When to use:** Any NestJS app with exactly one route needing the unparsed body (a webhook) alongside every other route needing normal parsed JSON.
**Example:**
```typescript
// backend/src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.enableCors({ origin: process.env.FRONTEND_URL, credentials: true });
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```
```typescript
// backend/src/billing/billing.controller.ts
import { Controller, Post, Req, Headers, RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

@Controller('billing')
export class BillingController {
  @Post('webhook')
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    // req.rawBody is a Buffer with the exact bytes Stripe sent;
    // req.body remains the normal parsed JSON everywhere else in the app.
    return this.billingService.handleWebhook(req.rawBody, signature);
  }
}
```
`[CITED: community pattern cross-checked against NestJS's Fastify raw-body e2e test in the nestjs/nest repo (github.com/nestjs/nest/blob/master/integration/nest-application/raw-body/e2e/fastify.spec.ts) and multiple independent Express-adapter writeups]` — MEDIUM confidence: this is NestJS's documented `NestApplicationOptions.rawBody` flag (present since Nest 8), not a hand-rolled workaround; a direct fetch of `docs.nestjs.com/faq/raw-body` did not return renderable content in this session (client-rendered page), so treat the exact option name as CITED rather than page-verified, and confirm the flag exists in the installed `@nestjs/core` version (`^11.0.1`) before relying on it in the plan.

**The `BillingController` must not be gated by `JwtAuthGuard`** — Stripe does not send an `Authorization: Bearer` header, and the class-level pattern this codebase already uses (`BooksController`, `GenerationController` both apply `@UseGuards(JwtAuthGuard)` at the class level) means `BillingController` must NOT copy that pattern wholesale; either put `BillingController`'s webhook route in its own unguarded controller, or apply `JwtAuthGuard` per-route to the three user-facing endpoints (`checkout`, `portal`, `subscription`, `payments`) and leave `webhook` bare.

### Pattern 2: One upsert function shared by webhook and return-sync (D-11/D-12)

**What:** Both the webhook handler and the checkout-return sync call the *same* `upsertSubscription(stripeSubscription)` function; neither path has its own copy of the write logic.
**When to use:** Whenever two independent triggers (a redirect and an async webhook) must converge on identical database state regardless of arrival order.
**Example:**
```typescript
// backend/src/billing/subscription-sync.service.ts
@Injectable()
export class SubscriptionSyncService {
  constructor(private prisma: PrismaService) {}

  async upsertFromStripeSubscription(sub: Stripe.Subscription, userId: string) {
    const periodEnd = sub.items.data[0]?.current_period_end; // Basil: NOT sub.current_period_end
    return this.prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        stripeCustomerId: sub.customer as string,
        stripeSubscriptionId: sub.id,
        stripePriceId: sub.items.data[0]?.price.id ?? '',
        status: sub.status,
        currentPeriodEnd: new Date(periodEnd * 1000),
      },
      update: {
        stripeSubscriptionId: sub.id,
        stripePriceId: sub.items.data[0]?.price.id ?? '',
        status: sub.status,
        currentPeriodEnd: new Date(periodEnd * 1000),
      },
    });
  }
}
```
Return-sync (`GET /billing/subscription?session_id=cs_...` handler, or a dedicated sync endpoint hit right after the redirect) retrieves the Checkout Session **expanded** to include the subscription, then calls the exact same method:
```typescript
const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['subscription'] });
const sub = session.subscription as Stripe.Subscription;
await this.subscriptionSync.upsertFromStripeSubscription(sub, userId);
```
Because `upsert` writes the *full current state* every time (not incrementing anything), running it twice — once from return-sync, once from the later webhook — converges to the same row. No separate "have I seen this already" check is needed for the subscription row itself; idempotency for the *side effects* (Payment row, receipt email) still needs its own guard — see Pitfall 3.
`[ASSUMED — architectural judgment applying the D-11/D-12 constraint, not sourced from a single canonical guide]` combined with `[CITED: general race-condition-closing pattern surfaced across multiple SaaS billing writeups — e.g. excessivecoding.com/blog/billing-webhook-race-condition-solution-guide, medium.com Stripe+Next.js integration posts]`, LOW-MEDIUM confidence on the exact shape, HIGH confidence on the underlying idempotent-upsert principle (it follows directly from Prisma's own `upsert` semantics).

### Pattern 3: SubscriptionGuard mirrors the existing RolesGuard

**What:** A `CanActivate` guard reading `req.user` (already populated by `JwtAuthGuard`/`JwtStrategy`) and the caller's `Subscription` row.
**Verbatim reference — the JWT payload shape this guard can rely on** [VERIFIED: backend/src/auth/strategies/jwt.strategy.ts:16-18]:
```typescript
validate(payload: { sub: string; email: string; role: string }) {
  return { id: payload.sub, email: payload.email, role: payload.role };
}
```
**Verbatim reference — the `Role` enum** [VERIFIED: backend/prisma/schema.prisma:122-125]:
```prisma
enum Role {
  USER
  ADMIN
}
```
**Verbatim reference — the guard pattern being copied** [VERIFIED: backend/src/auth/guards/roles.guard.ts:8-21]:
```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user?.role);
  }
}
```
**Example — `SubscriptionGuard` built on the same shape:**
```typescript
// backend/src/billing/guards/subscription.guard.ts
@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest();
    if (user?.role === 'ADMIN') return true; // D-17

    const subscription = await this.prisma.subscription.findUnique({
      where: { userId: user.id },
    });
    if (subscription?.status === 'active') return true;

    throw new HttpException(
      { code: 'SUBSCRIPTION_REQUIRED', message: 'An active subscription is required.' },
      HttpStatus.PAYMENT_REQUIRED, // 402 — recommended over 403, see below
    );
  }
}
```
Applied **method-level**, not class-level, per the codebase's existing controller shape [VERIFIED: backend/src/books/books.controller.ts:16-37, backend/src/generation/generation.controller.ts:6-20 — both controllers are `@Controller('books')` with class-level `@UseGuards(JwtAuthGuard)`]:
```typescript
@Post()
@UseGuards(SubscriptionGuard)
create(@Req() req: Request, @Body() body: CreateBookDto) { ... }
```

**Gate HTTP status recommendation (Claude's discretion, D-19 area):** `402 Payment Required` over `403 Forbidden`. 402 is the HTTP status semantically reserved for "payment is required to access this resource" and is unambiguous for the frontend to special-case; `403` in this codebase currently has no established "you're logged in but need to pay" meaning, and conflating it with genuine authorization-forbidden errors would make `fetchWithAuth`'s existing 401-only special-casing [VERIFIED: frontend/src/lib/auth.ts:21-32 — the fetch wrapper adds no status-code branching itself; branching happens in each page's `.then()`] harder to extend correctly. Recommend a body shape with a machine-readable `code` field (`SUBSCRIPTION_REQUIRED`) so the frontend's CTA-to-`/billing` state (D-09) keys off `code`, not a parsed message string.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Webhook signature verification | Manual HMAC-SHA256 comparison of the `Stripe-Signature` header | `stripe.webhooks.constructEvent(rawBody, signature, endpointSecret)` | Stripe's own SDK does the timestamp-tolerance check and timing-safe compare; a hand-rolled compare is a documented source of timing side-channels and off-by-one parsing bugs against Stripe's `t=...,v1=...` header format `[CITED: docs.stripe.com/webhooks/signature]`. |
| Card capture UI | A custom card form + `PaymentIntents` | Stripe Checkout (hosted page) | Checkout is what the phase's own success criteria describe ("complete a Stripe test-mode checkout"); hand-building a card form pulls PCI scope into the app for zero benefit at this stage. |
| Webhook idempotency ledger | A general-purpose `ProcessedWebhookEvent` table + custom TTL cleanup job | The `Payment.stripeInvoiceId` (and `Subscription.stripeSubscriptionId`) **unique constraints already required for other reasons**, caught as a Prisma `P2002` error | Per CLAUDE.md's minimalism rule, this phase does not need a second, general-purpose idempotency subsystem when the domain models' own natural keys (invoice id, subscription id) already provide exactly the dedup guarantee needed for the two side effects that actually need it (Payment row creation, receipt email send). |
| Subscription cancellation / card update UI | Bespoke `DELETE /billing/subscription`, card-update form | Stripe Customer Portal (`stripe.billingPortal.sessions.create`) | Already locked by D-18 — Customer Portal ships this for free and its events (`customer.subscription.updated`/`.deleted`) land on infrastructure this phase already builds. |
| Migration history for a `db push` database | Hand-editing `_prisma_migrations` or writing SQL INSERTs to fake a migration record | `prisma migrate diff --from-empty --to-schema-datamodel ... --script` piped into a file, then `prisma migrate resolve --applied <name>` | These are Prisma's own supported commands for exactly this situation (`[VERIFIED: npx prisma migrate diff --help / npx prisma migrate resolve --help, run against the installed prisma@6.19.3 in this repo, 2026-08-13]`); anything else risks the `_prisma_migrations` table format changing across Prisma versions. |

**Key insight:** every "don't hand-roll" item above is really the same lesson — Stripe and Prisma each ship one blessed mechanism for the exact failure mode this phase is worried about (signature forgery, migration-history corruption); the temptation to build a parallel mechanism (a custom idempotency table, a custom card form, a hand-edited migrations row) always adds a second source of truth that can drift from the first.

## Common Pitfalls

### Pitfall 1: Reading `subscription.current_period_end` (Basil removal)
**What goes wrong:** Code (and most tutorials/training data) reads `subscription.current_period_end` directly and gets `undefined`, silently writing `null`/`NaN` into `Subscription.currentPeriodEnd`.
**Why it happens:** The field moved to `subscription.items.data[0].current_period_end` in API version Basil (2025-03-31); this account/SDK combination is on or after Basil.
**How to avoid:** Always read the period end from `sub.items.data[0].current_period_end`, and reject (fail loud, not silently default) if `sub.items.data.length === 0`.
**Warning signs:** `/billing` renders "active until Invalid Date" or a null date.

### Pitfall 2: Reading `invoice.subscription` (deprecated)
**What goes wrong:** `invoice.subscription` reads as `undefined` on current API versions for Checkout-created subscriptions.
**Why it happens:** Deprecated → replaced by `invoice.parent.subscription_details.subscription`, only present when `invoice.parent.type === 'subscription_details'`.
**How to avoid:** Guard the type check before dereferencing; not every invoice has a `subscription_details` parent (e.g., one-off invoices, which this phase doesn't create, but the type guard costs nothing and prevents a crash on unexpected invoice shapes).
**Warning signs:** `Payment` rows created with a null/missing subscription linkage.

### Pitfall 3: `express.json()` / global body-parser ordering breaks signature verification
**What goes wrong:** If any JSON body-parsing happens before the webhook route sees the raw bytes, `constructEvent()` throws `No signatures found matching the expected signature for payload`.
**Why it happens:** Parsing re-serializes the body (whitespace/key-order changes), and the HMAC in the `Stripe-Signature` header was computed over Stripe's exact original bytes.
**How to avoid:** Use Nest's `rawBody: true` app option (Pattern 1 above) rather than a hand-ordered middleware stack — it preserves both `req.body` (parsed) and `req.rawBody` (exact bytes) simultaneously, so there is no "route registration order" footgun to get wrong. `[CITED: docs.stripe.com/webhooks/signature — "If express.json() is applied before your webhook route, it parses the request body before signature verification"]`
**Warning signs:** Webhook works when tested with `stripe trigger` immediately after boot, then mysteriously fails after another route is added — a strong sign a middleware-ordering approach (not `rawBody: true`) was used.

### Pitfall 4: Mixing the CLI's webhook secret with a Dashboard-registered endpoint's secret
**What goes wrong:** Signature verification fails for every event during local development.
**Why it happens:** `stripe listen` prints its own ephemeral `whsec_...` secret, distinct from any secret shown for a Dashboard-created webhook endpoint. `STRIPE_WEBHOOK_SECRET` must match whichever one is actually delivering events.
**How to avoid:** For local dev (`stripe listen --forward-to localhost:3005/billing/webhook`), use the secret `stripe listen` prints at startup, not a Dashboard value.
**Warning signs:** `Webhook signature verification failed` errors that persist even though the payload "looks right" when logged.

### Pitfall 5: Creating a duplicate Stripe Customer per checkout attempt
**What goes wrong:** A user who abandons checkout and retries (or double-clicks the pricing CTA) ends up with two Stripe Customer objects, splitting their payment history and confusing the Customer Portal.
**Why it happens:** `stripe.checkout.sessions.create({ customer_email: user.email, ... })` without `customer:` creates a fresh Customer every time if not reusing an existing one.
**How to avoid:** Before creating a Checkout Session, look up whether the user already has a `stripeCustomerId` (on their `Subscription` row, if one exists from a prior attempt) and pass `customer: existingId` instead of `customer_email`.
**Warning signs:** Multiple Customers in the Stripe test Dashboard sharing the same email.

### Pitfall 6: Deleting the `Subscription` row on `customer.subscription.deleted`
**What goes wrong:** Deleting the row (instead of setting `status: 'canceled'`) loses `stripeCustomerId`, so a later Customer Portal button has nothing to redirect to, and a re-subscribe flow can't tell it should reuse the existing Stripe Customer (Pitfall 5 again, but self-inflicted).
**Why it happens:** "Cancelled" is conceptually treated as "gone," but Stripe's own object model keeps the Customer and Subscription objects around (in a terminal `canceled` state) indefinitely.
**How to avoid:** `customer.subscription.deleted` is an `upsertFromStripeSubscription` call like every other subscription event (Pattern 2), not a `prisma.subscription.delete()`.
**Warning signs:** "Manage subscription" button 404s or errors for a user who previously cancelled.

### Pitfall 7: A mail failure taking down the webhook's 200 response
**What goes wrong:** If `MailService.sendReceipt()` throws (network error, bad API key) and that exception propagates out of the `invoice.paid` handler, Nest returns a 5xx to Stripe, which then retries the *entire* event — potentially re-running subscription upserts and (if not idempotent) creating a duplicate `Payment` row.
**Why it happens:** Treating the receipt email as part of the "must succeed" webhook path instead of a best-effort side effect (D-24 explicitly calls this out).
**How to avoid:** Wrap the `MailService` call in try/catch inside the webhook handler; log and swallow. The webhook handler's success is defined by "did the Subscription/Payment DB write succeed," not "did the email send."
**Warning signs:** Stripe Dashboard shows repeated retries of the same `invoice.paid` event; duplicate `Payment` rows for one invoice.

### Pitfall 8: Calling `billingPortal.sessions.create` before the Portal is configured
**What goes wrong:** `stripe.billingPortal.sessions.create(...)` returns a 400 error the first time it's called on a fresh test-mode account.
**Why it happens:** The Customer Portal needs a one-time configuration (branding, which features are enabled — cancel, update payment method, etc.) set up once via the Stripe Dashboard (or `billingPortal.configurations.create`) before any session can be created against it.
**How to avoid:** Document this as a manual one-time setup step in the Stripe test Dashboard, alongside D-03's manual Product/Price creation — the phase's env-var-driven "everything else is created by hand in the Dashboard" convention already covers this.
**Warning signs:** "Manage subscription" throws immediately in a fresh test-mode Stripe account but works fine in an account that's been used with Checkout/Portal before.

## Code Examples

### Minimum webhook event set (D-12's "beyond the three named" — Claude's discretion, resolved here)

```typescript
// backend/src/billing/billing.controller.ts (webhook dispatch)
switch (event.type) {
  case 'checkout.session.completed': {
    const session = event.data.object as Stripe.Checkout.Session;
    const sub = await stripe.subscriptions.retrieve(session.subscription as string);
    await this.subscriptionSync.upsertFromStripeSubscription(sub, session.client_reference_id!);
    break;
  }
  case 'customer.subscription.updated':
  case 'customer.subscription.deleted': {
    const sub = event.data.object as Stripe.Subscription;
    await this.subscriptionSync.upsertFromStripeSubscriptionByCustomer(sub);
    break;
  }
  case 'invoice.paid': {
    const invoice = event.data.object as Stripe.Invoice;
    await this.paymentsService.recordPayment(invoice); // idempotent on stripeInvoiceId
    await this.mailService.sendReceipt(invoice).catch((e) => this.logger.error('receipt email failed', e));
    break;
  }
  case 'invoice.payment_failed': {
    const invoice = event.data.object as Stripe.Invoice;
    await this.subscriptionSync.markPastDue(invoice); // status only, no Payment row
    break;
  }
  default:
    // ignore everything else — Stripe sends many event types this phase doesn't act on
    break;
}
```
`checkout.session.completed`, `invoice.paid`, `invoice.payment_failed` are Stripe's own documented minimum set for Checkout Subscriptions [CITED: docs.stripe.com/billing/subscriptions/webhooks — "the minimum event types to monitor... checkout.session.completed... invoice.paid... invoice.payment_failed"]. `customer.subscription.updated`/`.deleted` are added because D-12 explicitly requires the webhook to track "renewals, cancellations" as *status* transitions (e.g., `active` → `past_due` → `canceled`), which invoice events alone don't fully signal — this addition is Stripe's own supplementary guidance on the same page, not an invented event. MEDIUM confidence (page fetched directly this session).

### Payment history — what triggers a row (resolves an ambiguity in D-22)

D-22 says a `Payment` row is created "for every Stripe invoice event," but only names `invoice.paid` explicitly for the receipt email (D-23). **Recommendation:** create a `Payment` row only on `invoice.paid` (a row represents money actually collected — "payment history," not "invoice attempt history"). `invoice.payment_failed` updates `Subscription.status` only, with no `Payment` row. This is the more common interpretation of "payment history" and keeps the `/billing` table meaningful (a failed charge attempt isn't a payment). **Flagged as an open question below** — the exact scope of "every invoice event" should be confirmed with the product owner if the planner wants certainty before committing the schema.

### Idempotent payment recording
```typescript
async recordPayment(invoice: Stripe.Invoice) {
  try {
    await this.prisma.payment.create({
      data: {
        userId: /* resolved via subscription lookup */,
        stripeInvoiceId: invoice.id,
        amountPaid: invoice.amount_paid,
        currency: invoice.currency,
        paidAt: new Date(invoice.status_transitions.paid_at! * 1000),
      },
    });
  } catch (e) {
    if (e.code === 'P2002') return; // already recorded — webhook retry, ignore
    throw e;
  }
}
```

### Mail service with credential-free fallback (D-24)
```typescript
// backend/src/billing/mail.service.ts
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;

  constructor(private config: ConfigService) {
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    this.resend = apiKey ? new Resend(apiKey) : null;
  }

  async sendReceipt(to: string, subject: string, html: string) {
    if (!this.resend) {
      this.logger.log(`[mail fallback] would send to ${to}: ${subject}\n${html}`);
      return;
    }
    await this.resend.emails.send({ from: 'billing@storycraft.app', to, subject, html });
  }
}
```
`[CITED: resend.com/docs/send-with-nodejs for the `resend.emails.send({ from, to, subject, html })` call shape]`; the credential-presence branch and logging fallback are `[ASSUMED]` — this is the researcher's design to satisfy D-24, not a pattern found in an official source, since "log instead of send" is app-specific policy, not an SDK feature. Note this deviates from `ConfigService.getOrThrow` (used for every other required secret in this codebase, e.g. `JWT_SECRET`) *by design* — `RESEND_API_KEY` is the one secret in this phase that is allowed to be absent.

### Prisma baseline command sequence (D-20)
Verified directly against the installed CLI in this repository (`prisma@6.19.3`) in this session:
```bash
$ cd backend
$ npx prisma migrate diff --help
# confirms flags: --from-empty, --to-schema-datamodel, --script  [VERIFIED: npx prisma migrate diff --help output, 2026-08-13]
$ npx prisma migrate resolve --help
# confirms: --applied <migration-name>  [VERIFIED: npx prisma migrate resolve --help output, 2026-08-13]
```
Baseline sequence (must run before any new migration is generated):
```bash
mkdir -p backend/prisma/migrations/0_init
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel prisma/schema.prisma \
  --script > prisma/migrations/0_init/migration.sql
npx prisma migrate resolve --applied 0_init
```
This is read-only against the live database (`migrate diff` "does not write to your datasource(s)" [VERIFIED: `npx prisma migrate diff --help` output]) — it only writes a local SQL file — and `migrate resolve --applied` marks `0_init` as already-applied in `_prisma_migrations` without executing its SQL. The path matches `prisma.config.ts`'s declared `migrations.path: "prisma/migrations"` [VERIFIED: backend/prisma.config.ts:9]. **Do not run `prisma migrate reset`** at any point in this phase — that command drops and recreates the database.

After baselining, the `Subscription`/`Payment` addition is a normal `npx prisma migrate dev --name add_subscription_and_payment`.

### Jest: mocking the Stripe SDK for unit tests
```typescript
// billing.service.spec.ts
const stripeMock = {
  checkout: { sessions: { create: jest.fn(), retrieve: jest.fn() } },
  webhooks: { constructEvent: jest.fn() },
  billingPortal: { sessions: { create: jest.fn() } },
};

const moduleRef = await Test.createTestingModule({
  providers: [
    BillingService,
    { provide: STRIPE_CLIENT, useValue: stripeMock }, // custom DI token, not a jest.mock('stripe') module mock
    { provide: PrismaService, useValue: prismaMock },
  ],
}).compile();
```
`[CITED: community pattern — javascript.plainenglish.io "Mock Stripe API in Node.js with Jest"]`, LOW confidence — no single canonical Nest+Stripe testing guide was found; the DI-token-override approach is recommended over `jest.mock('stripe')` module mocking because it matches this codebase's existing constructor-injection style [VERIFIED: backend/src/books/books.service.ts:17-20 — every service takes its dependencies via constructor injection, e.g. `constructor(private prisma: PrismaService, private s3: S3Service) {}`] and avoids brittle module-mock hoisting rules.

### Jest e2e: constructing a valid webhook signature without hitting the network
```typescript
// test/billing.e2e-spec.ts
const payload = JSON.stringify(fixtureEvent);
const header = stripe.webhooks.generateTestHeaderString({
  payload,
  secret: process.env.STRIPE_WEBHOOK_SECRET!,
});

await request(app.getHttpServer())
  .post('/billing/webhook')
  .set('stripe-signature', header)
  .set('Content-Type', 'application/json')
  .send(payload)
  .expect(200);
```
`[CITED: community writeups — chekkan.com "Unit testing stripe webhook", dev.to "How to test Stripe webhook signatures locally"]`, LOW confidence — `generateTestHeaderString` itself is a real, documented `stripe-node` test utility referenced across multiple independent sources and a GitHub issue on `stripe/stripe-node`, but no official Stripe docs page was found describing it directly in this session; verify its exact signature (`generateTestHeaderString({ payload, secret, timestamp? })`) against the installed `stripe` package's TypeScript types before the plan locks the test helper's shape.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| `subscription.current_period_end` | `subscription.items.data[0].current_period_end` | API version Basil, 2025-03-31 | Every pre-2025 Stripe tutorial (a majority of what exists in training data) reads the field from the wrong place. |
| `invoice.subscription` | `invoice.parent.subscription_details.subscription` (guarded by `invoice.parent.type`) | Deprecated in a recent API version cycle alongside Basil-era invoice restructuring | Same staleness risk as above for any invoice→subscription lookup. |

**Deprecated/outdated:** Any code sample (including from this researcher's own training data) that reads `subscription.current_period_end` or `invoice.subscription` directly should be treated as wrong for this account's API version, not merely "an older style."

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `rawBody: true` is the correct/sufficient `NestFactory.create` option for this Nest version (`^11.0.1`) with the default Express adapter, with no additional Express-specific wiring needed. | Architecture Patterns — Pattern 1 | If wrong, webhook signature verification fails at first test and the plan needs a fallback (manual body-parser reordering) — a same-day fix, not a redesign, but wastes a plan cycle if unflagged. |
| A2 | Deleting a `Subscription` row on cancellation is wrong; upserting to `status: 'canceled'` is right (Pitfall 6). | Common Pitfalls #6 | If the planner instead deletes the row, a canceled user's "Manage subscription" button breaks and re-subscribe duplicates the Stripe Customer — a data-quality bug discovered late, not a crash. |
| A3 | `Payment` rows should be created only on `invoice.paid`, not on `invoice.payment_failed` (resolving D-22's "every Stripe invoice event" ambiguity). | Code Examples — Payment history | If the owner actually wanted failed attempts recorded too, the `/billing` table under-reports; low severity, easy schema fix (add `status` column) but changes the migration. |
| A4 | `stripe.webhooks.generateTestHeaderString({ payload, secret, timestamp? })` is the correct call shape for building e2e test signatures. | Code Examples — Jest e2e | If the real signature differs, the e2e test file needs a small rewrite; does not block the rest of the plan since it's test-only code. |
| A5 | Community DI-token mocking (`{ provide: STRIPE_CLIENT, useValue: stripeMock }`) is preferable to `jest.mock('stripe')` for this codebase. | Code Examples — Jest unit mocking | Purely a testing-style choice; either approach works, so risk is low (stylistic drift from the rest of the codebase at worst). |
| A6 | Resend's `MailService` should read `RESEND_API_KEY` via `ConfigService.get` (not `getOrThrow`) as the one deliberate exception to this codebase's existing `getOrThrow`-for-required-secrets convention. | Code Examples — Mail service | If a reviewer expects `getOrThrow` everywhere for consistency, this needs a one-line comment explaining why — cosmetic risk only, D-24 explicitly requires the credential to be optional. |

**If this table is empty:** N/A — six assumptions logged above; none block planning, but A1 and A3 are worth a quick owner/planner confirmation since they affect schema or bootstrap shape.

## Open Questions

1. **Does a `Payment` row get created for `invoice.payment_failed`, or only `invoice.paid`?**
   - What we know: D-22 says "every Stripe invoice event"; D-23 (the email) is explicitly scoped to `invoice.paid` only.
   - What's unclear: whether "every invoice event" was meant literally (including failures) or loosely (every *successful* invoice).
   - Recommendation: Treat as `invoice.paid`-only (A3 above) unless the planner or product owner says otherwise; a `status` column can be added later at zero migration cost if failed attempts turn out to be wanted.

2. **Is `Subscription.status` a Prisma enum or a raw mirrored Stripe string?** (Explicitly Claude's discretion per D-19/context.)
   - What we know: Stripe's own subscription status has 8 values (`trialing`, `active`, `incomplete`, `incomplete_expired`, `past_due`, `canceled`, `unpaid`, `paused`), several irrelevant to this phase (no trials offered).
   - What's unclear: whether type-safety (enum) is worth a migration every time Stripe's status set changes, versus a `String` column the guard compares with `=== 'active'`.
   - Recommendation: a raw `String` column. This phase's `SubscriptionGuard` only ever needs `status === 'active'`; an enum would need updating (a new migration) if Stripe ever adds a status this app hasn't seen, for zero behavioral benefit over a string comparison. This is a judgment call the planner should feel free to override.

3. **Where does `stripeCustomerId` live, and when is the Stripe Customer created?** (Explicitly Claude's discretion.)
   - What we know: D-19 describes the `Subscription` model itself as holding "the Stripe customer + subscription identifiers."
   - What's unclear: whether it should *also* live on `User` for convenience before any `Subscription` row exists.
   - Recommendation: `stripeCustomerId` lives only on `Subscription`, created lazily at first checkout attempt (not at Google login) — most users may never subscribe, and creating a Stripe Customer per signup is unnecessary API surface for no product benefit (see Pitfall 5 for the reuse-on-retry nuance).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|--------------|-----------|---------|----------|
| Stripe test-mode account (Product + Price created by hand, D-03) | All of REQ-PAYMENTS | Cannot verify from this environment — requires a Stripe Dashboard login | — | None — this is a manual, human-only setup step; the plan must include a `checkpoint:human-verify` for "create the $5/month test Price and set `STRIPE_PRICE_ID`" before any checkout code can be exercised end-to-end. |
| Stripe CLI (`stripe listen --forward-to ...`) | Local webhook delivery during manual UAT (per CONTEXT.md's Specific Ideas verification note) | ✗ — not found on this machine (`command -v stripe` empty) | — | e2e tests substitute `generateTestHeaderString` to POST synthetic signed events directly, bypassing the need for `stripe listen` in CI/automated testing. For manual UAT, a human needs to install it (`brew install stripe/stripe-cli/stripe` on macOS) before the "cancel in Portal → generation re-blocked" verification leg can run. |
| Docker services (Postgres, Redis, MinIO) | Every e2e test (bootstraps full `AppModule`, per the existing `app.e2e-spec.ts` pattern) | ✓ — `storycraft-postgres-1`, `storycraft-redis-1`, `storycraft-minio-1` all `Up` at time of research | postgres:16-alpine, redis:7-alpine, minio/minio:latest | — |
| Node/npm | Everything | ✓ (implied — `npm view` succeeded against the live registry) | not directly checked this session, backend targets Node per `@types/node: ^24.0.0` | — |
| `RESEND_API_KEY` | The one D-23 receipt email actually sending (vs. falling back to a log line) | Not configured (no `.env` inspection performed — permission-restricted in this session) | — | D-24's fallback is designed exactly for this: the billing flow is fully testable without a real Resend credential. |

**Missing dependencies with no fallback:**
- Stripe test-mode Product/Price — must be created by a human in the Dashboard before any checkout code path can be exercised (D-03 already anticipates this).

**Missing dependencies with fallback:**
- Stripe CLI — e2e/automated tests don't need it (synthetic signatures); only the manual UAT leg does.
- `RESEND_API_KEY` — D-24's log-fallback covers it.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 30 + ts-jest 29 [VERIFIED: backend/package.json — `"jest": "^30.0.0"`, `"ts-jest": "^29.2.5"`] |
| Config file | Unit: inline `jest` block in `backend/package.json` (`rootDir: "src"`, `testRegex: ".*\\.spec\\.ts$"`) [VERIFIED: backend/package.json]. e2e: `backend/test/jest-e2e.json` (`rootDir: "."`, `testRegex: ".e2e-spec.ts$"`) [VERIFIED: backend/test/jest-e2e.json] |
| Quick run command | `npm test -- billing` (unit, from `backend/`) |
| Full suite command | `npm test && npm run test:e2e` (from `backend/`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|--------------------|-------------|
| REQ-SUBSCRIPTION | `upsertFromStripeSubscription` writes correct `status`/`currentPeriodEnd` from a fixture Stripe.Subscription | unit | `npx jest subscription-sync.service.spec.ts` | ❌ Wave 0 |
| REQ-SUBSCRIPTION | `GET /billing/subscription` returns the caller's own subscription only | e2e | `npm run test:e2e -- billing` | ❌ Wave 0 |
| REQ-PAYMENTS | `POST /billing/checkout` creates a Session with `STRIPE_PRICE_ID` and the caller's `userId` as `client_reference_id` | unit | `npx jest billing.service.spec.ts` | ❌ Wave 0 |
| REQ-PAYMENTS | Webhook with a valid signature for `checkout.session.completed` activates a subscription; invalid signature is rejected (400, no DB write) | e2e | `npm run test:e2e -- billing.webhook` | ❌ Wave 0 |
| REQ-PAYMENTS | A duplicated `invoice.paid` delivery (same `stripeInvoiceId`) does not create a second `Payment` row | unit or e2e | `npx jest payments.service.spec.ts` | ❌ Wave 0 |
| REQ-PAYMENTS | Return-sync (`session_id` present) and a later webhook for the same subscription converge on one `Subscription` row | e2e | `npm run test:e2e -- billing.sync` | ❌ Wave 0 |
| REQ-ACCESS-GATING | `SubscriptionGuard` blocks `POST /books` / `GET /books/:id/stream` for a user with no `Subscription` row | unit | `npx jest subscription.guard.spec.ts` | ❌ Wave 0 |
| REQ-ACCESS-GATING | `SubscriptionGuard` allows `Role.ADMIN` through with no subscription | unit | `npx jest subscription.guard.spec.ts` | ❌ Wave 0 |
| REQ-ACCESS-GATING | `GET /books`, `GET /books/:id`, `/characters` remain reachable with no subscription (D-15 regression guard) | e2e | `npm run test:e2e -- books` | ❌ Wave 0 (extend existing suite, none currently exists for `/books`) |

### Sampling Rate
- **Per task commit:** `npx jest <touched-spec-file>` (fast, no DB required for unit specs using mocked Prisma/Stripe).
- **Per wave merge:** `npm test && npm run test:e2e` (e2e needs Docker services up — already running in this environment).
- **Phase gate:** Full suite green before `/gsd-verify-work`, plus the manual Stripe CLI UAT leg described in CONTEXT.md's Specific Ideas (checkout → generation unblocked → Portal cancel → generation reblocked).

### Wave 0 Gaps
- [ ] `backend/src/billing/subscription-sync.service.spec.ts` — covers REQ-SUBSCRIPTION
- [ ] `backend/src/billing/billing.service.spec.ts` — covers REQ-PAYMENTS (checkout/portal session creation)
- [ ] `backend/src/billing/guards/subscription.guard.spec.ts` — covers REQ-ACCESS-GATING
- [ ] `backend/test/billing.e2e-spec.ts` — covers REQ-PAYMENTS webhook + return-sync, needs a `generateTestHeaderString`-based fixture helper (no existing helper in this codebase — `backend/test/` currently has only the default `app.e2e-spec.ts`)
- [ ] `backend/test/fixtures/stripe-events.ts` (or similar) — canned `Stripe.Event` payloads for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`
- [ ] No test framework install needed — Jest/ts-jest/supertest are already present and configured; this is purely new spec files.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|----------------|---------|-------------------|
| V2 Authentication | Partial | No change to the existing Google OAuth + JWT flow; the webhook route is the one deliberate exception that bypasses `JwtAuthGuard` entirely (Stripe cannot present a bearer token) — its trust boundary is the Stripe signature, not a JWT. |
| V3 Session Management | No | Frontend remains client-side `localStorage` token storage, unchanged by this phase. |
| V4 Access Control | Yes | `SubscriptionGuard`, method-level per D-14/D-15, `Role.ADMIN` bypass reading the existing signed JWT `role` claim (no new privilege source introduced). |
| V5 Input Validation | Yes | The webhook body is untrusted network input from Stripe's perspective, but signature verification (not schema validation) is the actual control — an unsigned/mis-signed payload is rejected before any field is read. Checkout/portal request bodies never accept a client-supplied `priceId` or `userId`; both come from server-side config (`STRIPE_PRICE_ID`) and the JWT (`req.user.id`) respectively. |
| V6 Cryptography | Yes | HMAC-SHA256 signature verification is entirely delegated to `stripe.webhooks.constructEvent` — never hand-rolled (see Don't Hand-Roll). |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|----------------------|
| Forged webhook POST to `/billing/webhook` (attacker claims a fake `checkout.session.completed`) | Spoofing | `stripe.webhooks.constructEvent()` verification before any DB write; reject with 400 on failure, log and stop — never process an unverified event body. |
| Replay of a captured legitimate webhook payload | Replay / Tampering | Stripe's signature includes a timestamp with a tolerance window that `constructEvent` checks automatically; the `Payment.stripeInvoiceId` unique constraint additionally makes even a successful replay a no-op side-effect-wise. |
| IDOR via a client-supplied `priceId` or target `userId` on `POST /billing/checkout` | Tampering | `STRIPE_PRICE_ID` is read server-side from `ConfigService`, never accepted in the request body; `userId` comes from `req.user.id` (JWT), never from the body — mirrors the existing `BooksService.create` pattern of trusting `req.user`, not client-supplied IDs, for ownership. |
| Privilege bypass via a forged `role` claim to skip the subscription check | Elevation of Privilege | `role` is read from the already-signature-verified JWT (unchanged `JWT_SECRET` signing); nothing in this phase adds a new way to set `role` outside the existing, unmodified auth flow. |
| Resend API key or rendered receipt content leaking into logs | Information Disclosure | `RESEND_API_KEY` is read via `ConfigService`, never logged; the D-24 fallback log line does include the recipient email and receipt HTML by design (it's the only way to verify the email in sandbox per D-25) — treat this as an accepted low-stakes internal-log tradeoff, not a leak, since it is server-side application log output, not exposed to any client. |

## Sources

### Primary (HIGH confidence)
None — no Context7 MCP tool was available in this session; all findings are WebSearch/WebFetch-sourced (see Secondary/Tertiary below). Two facts are `[VERIFIED]` via direct execution of the installed CLI (`npx prisma migrate diff --help`, `npx prisma migrate resolve --help`, `npm view stripe version`, `npm view resend version`), which is the strongest evidence available in this session, though the classify-confidence seam scores tool-verified-but-not-authoritative-source claims as HIGH only when paired with an authoritative source — these are recorded as VERIFIED inline at point of use rather than bucketed here.

### Secondary (MEDIUM confidence, official docs fetched directly this session)
- [docs.stripe.com/webhooks/signature](https://docs.stripe.com/webhooks/signature) — signature verification mechanics, `express.json()` ordering pitfall
- [docs.stripe.com/billing/subscriptions/webhooks](https://docs.stripe.com/billing/subscriptions/webhooks) — minimum event set, status transition table, invoice event lifecycle
- [prisma.io/docs/orm/prisma-migrate/workflows/baselining](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining) — baseline workflow (cross-checked against the installed CLI's own `--help` output, which corrected one flag name the fetched summary got wrong: `--to-schema-datamodel`, not `--to-schema`)
- `npx prisma migrate diff --help` / `npx prisma migrate resolve --help` — run directly against `prisma@6.19.3` in `backend/`, 2026-08-13
- `npm view stripe version` (22.5.0), `npm view resend version` (6.19.0) — npm registry, 2026-08-13

### Tertiary (LOW confidence, WebSearch snippets / community blogs, marked for validation)
- NestJS `rawBody: true` option shape (multiple independent dev.to/Medium posts + a Fastify e2e test in the `nestjs/nest` repo; official `docs.nestjs.com/faq/raw-body` did not render for direct fetch in this session)
- Stripe webhook idempotency pattern (hookdeck.com, sendpromptly.com, snowinch.com blog posts — consistent across sources but no single official Stripe "how to idempotency" guide was fetched directly)
- Checkout-return vs. webhook race-condition pattern (excessivecoding.com, multiple Medium Stripe+Next.js integration posts)
- Jest mocking of the `stripe` SDK (javascript.plainenglish.io)
- `stripe.webhooks.generateTestHeaderString` usage (chekkan.com, dev.to, a `stripe/stripe-node` GitHub issue — the utility itself is real but its exact parameter shape should be confirmed against the installed package's `.d.ts` before the plan locks it in)
- Resend + NestJS wiring (resend.com/nodejs official docs page fetched via search snippet, `nest-resend`/`nestjs-resend` community packages — recommendation is to skip these wrapper packages and inject `Resend` directly per this codebase's existing DI style)
- `stripe.billingPortal.sessions.create` usage (docs.stripe.com API reference page, reached via search snippet not full fetch)

## Metadata

**Confidence breakdown:**
- Standard stack (stripe/resend versions): HIGH — directly verified against npm registry this session, matches orchestrator-supplied facts.
- Prisma migration baseline: HIGH — command flags directly verified against the installed CLI's `--help` output in this repository.
- Stripe webhook event set & signature mechanics: MEDIUM — official docs.stripe.com pages fetched directly.
- rawBody/NestJS wiring, idempotency shape, Jest mocking patterns, Resend-in-Nest wiring: LOW — WebSearch-snippet-sourced community patterns, no single canonical/official source fetched directly; flagged in the Assumptions Log for planner attention.
- Package legitimacy: MEDIUM-risk-flagged — both `stripe` and `resend` scored `[SUS]` by the automated legitimacy heuristic on a "too-new latest version" signal that appears to be a false positive given their download counts and official-org repos, but the planner must still gate installation behind a human check per protocol.

**Research date:** 2026-08-13
**Valid until:** 2026-09-12 (30 days — Stripe API/SDK and Prisma CLI are both fast-moving; re-verify package versions and any newly-deprecated fields if planning is delayed past this window)
