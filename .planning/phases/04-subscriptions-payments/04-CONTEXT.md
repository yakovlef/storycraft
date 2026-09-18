# Phase 4: Subscriptions & Payments - Context

**Gathered:** 2026-07-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Stripe subscriptions in **test mode only**, with **exactly one paid plan**, gating AI story generation. Delivers: a `Subscription` model linked to `User`, a `billing` module (checkout session, webhook, subscription status, customer portal), a `SubscriptionGuard` on the two generation endpoints, and the billing UI (single-plan `#pricing` card on the landing, a `/billing` page, a plan badge in the shell).

**Sandbox only.** No live Stripe keys, no production payment flow, no tax/VAT, no invoicing UI.

**Not a quota phase.** The plan is unlimited generation — there is no usage counter, no free tier, no per-book pricing. Any decision that requires counting usage is out of scope (see Deferred Ideas).

</domain>

<decisions>
## Implementation Decisions

### The pricing mockup models a product that does not exist (the load-bearing finding)

`design/landing.html` `#pricing` renders **three** tiers — Free Trial ($0, "Preview the first 5 pages", "Watermarked preview PDF"), Family ($12/mo, "or $19 per single book"), Gift ($29, one-off, "Send as a gift link") — and almost every promised feature is absent from the live product:

- **PDF / print-ready / watermark** — `Book.pdfUrl` exists in the schema but nothing generates a PDF. That is Phase 8.
- **"Up to 4 characters per book"** — `Book.characterId` is a single optional FK. One character per book.
- **"Regenerate pages anytime"** — no such endpoint. Closest is the Phase 7 AI story editor.
- **"Preview the first 5 pages"** — generation is all-or-nothing over SSE; there is no partial/preview mode.
- **"Send as a gift link"** — no sharing at all. That is Phase 6.

This is the **same defect Phase 3.1 recorded as D-01**: `design/` was drawn for a superseded product and is authoritative for visual language only, never for product facts.

- **D-01:** `#pricing` collapses to **one card** for the single real plan, with feature bullets derived from what the product actually does. Never ship a plan card that promises an unbuilt feature. The mockup's three-card grid is a visual reference for the card, not a spec for the offering.

### Plan parameters
- **D-02:** One plan, **$5/month**, recurring. USD. *(Amended 2026-08-13 — was $12/month, the mockup's Family-tier figure. See D-21.)*
- **D-03:** Product + Price are created **by hand in the Stripe test Dashboard**; the backend reads `STRIPE_PRICE_ID` from `.env`. No plan table, no seeding script — this matches how every other external credential already works (`GOOGLE_CLIENT_ID`, `OPENROUTER_API_KEY`, `S3_*`).
- **D-04:** Plan card copy states only what exists: unlimited story generation, AI illustrations, reusable characters. Exact wording is Claude's discretion (see below).

### Payment entry points
- **D-05:** Landing `#pricing` CTA → real checkout. **This amends Phase 3.1's D-10**, which routed those CTAs to `/login` precisely because checkout did not exist yet. A signed-out visitor must still pass through Google auth before checkout — checkout needs a `userId`.
- **D-06:** New **`/billing`** page in the authenticated shell: subscription status + subscribe/manage button.
- **D-07:** The sidebar gains a fifth item, `Billing` → `/billing`. **This amends Phase 3.1's D-03/D-04**, which removed it under "do not render links to nothing". It now has something behind it.
- **D-08:** The shell's **plan badge returns** (`design/dashboard.html` `Family plan` badge), driven by real subscription status. The **`usage-card` stays out** — Phase 3.1's D-06 deferred it here, but the plan is unlimited, so there is nothing to count. Reinstating it would mean inventing a quota.
- **D-09:** Blocked generation shows an in-app state with a CTA to `/billing` (hard block, decided by the product owner).

### Checkout return and the webhook race
- **D-10:** **The race is real and must be closed in code.** Stripe redirects the user to the success URL immediately; `checkout.session.completed` arrives afterwards (in sandbox, via `stripe listen` — plus tunnel latency). A success page that naively reads `GET /billing/subscription` will tell a user who just paid that they have no subscription.
- **D-11:** Closed by **synchronising on return**: the success URL carries `{CHECKOUT_SESSION_ID}`; the backend retrieves that session from Stripe and upserts the subscription through **the same code path the webhook uses**. Not frontend polling, not a "wait a minute" message.
- **D-12:** The webhook stays the **source of truth** for the lifecycle (renewals, cancellations, payment failures). Return-sync is a read-through, not a replacement — it must be idempotent against the webhook arriving after it.
- **D-13:** Success URL → `/billing` (user sees "active until {date}" — confirmation of what they bought). Cancel URL → `/billing`, **silently**, no error state. Backing out of checkout is not a failure.

### Gating rules
- **D-14:** `SubscriptionGuard` on exactly two endpoints: `POST /books` (creation) and `GET /books/:id/stream` (generation). These are where OpenRouter tokens get spent.
- **D-15:** **Reading is never gated.** `GET /books`, `GET /books/:id`, and all of `/characters` stay open to any authenticated user, forever. An expired subscriber keeps everything they already paid for.
- **D-16:** The guard checks subscription state **at request time**, not at book-creation time. A `DRAFT` created while subscribed but never streamed is blocked once the subscription lapses. No "paid for" flag on `Book` — that field and its logic do not need to exist.
- **D-17:** **`Role.ADMIN` passes the guard** without a subscription. The enum and the `role` claim already exist in the JWT payload (`jwt.strategy.ts`) and are currently unused; this needs no new entity. Rejected: a `BILLING_ENABLED` env flag — a forgotten flag in production opens generation to everyone.

### Post-purchase lifecycle
- **D-18:** **Stripe Customer Portal**, reached by a "Manage subscription" button (`POST /billing/portal` → redirect). Cancellation, card updates, and invoices come free and land back as `customer.subscription.updated` / `.deleted` webhooks — which the phase already handles. No bespoke cancel endpoint, no invoice UI.

### Data & migrations
- **D-19:** `Subscription` model, linked to `User`, holding the Stripe customer + subscription identifiers, status, price id, and current period end. Exact field list is Claude's discretion.
- **D-20:** **Prisma migrations start here.** `prisma/migrations/` does not exist — the schema was pushed with `db push`, though `prisma.config.ts` already declares a migrations path and `INTEGRATIONS.md` wrongly claims migrations exist. The planner must baseline the current schema before adding the `Subscription` migration, and must not assume the prod database (see `.planning/PROJECT.md`) is safe to reset. Decided by the product owner.

### Amendments — 2026-08-13 (owner)

Three scope changes decided after the original context was gathered. They widen the phase; nothing above is removed except where stated.

- **D-21:** Plan price is **$5/month**, not $12. Amends D-02. The Stripe test Price, the landing `#pricing` card, and any copy that names a figure must all read $5.
- **D-22:** **Payment history is in scope.** A `Payment` row is persisted for every Stripe invoice event and rendered as a table on `/billing`. This is new — the original context had only subscription status plus the Customer Portal button. Rejected: reading `stripe.invoices.list` live on every page view — the owner's requirement is to *record* transactions, not to proxy Stripe's copy of them, and it would put page rendering on Stripe's availability.
- **D-23:** **Transactional email is in scope**, partially undeferring the Deferred entry below. Provider is **Resend**. Exactly one email ships: the **payment receipt**, sent on `invoice.paid` (so it covers both first payment and every renewal). Activation, cancellation, and dunning emails stay deferred.
- **D-24:** The mail service needs a **credential-free fallback**: with no `RESEND_API_KEY` configured it logs the rendered email instead of sending, so the whole billing flow is testable without real provider credentials. Email is explicitly the low-stakes part of this phase — a mail failure must never fail a webhook, which always returns 200.
- **D-25:** **Stripe does not send customer emails from a sandbox** — receipts for test-key payments are not delivered, only visible in the Dashboard. Our own sender is therefore the only way to verify D-23 in test mode; "Stripe will email them" is not an option here.

- **D-26:** Answers RESEARCH.md Open Question 1 — a `Payment` row is written for **both** `invoice.paid` (status paid) and `invoice.payment_failed` (status failed). The owner's requirement is to record *all* transactions, and a visible failed charge is what explains a lapsed subscription to the user. D-23 is unaffected: still only the receipt email, no failure email.

**API facts pinned at planning time** (verified against Stripe docs, 2026-08-13) — the planner must not follow older tutorials on these three points:
- `subscription.current_period_end` was **removed** in API version Basil (2025-03-31). The period end lives on `subscription.items.data[0].current_period_end`.
- `invoice.subscription` is **deprecated** → `invoice.parent.subscription_details.subscription`, guarded by `invoice.parent.type === 'subscription_details'`.
- Signature verification needs the **unparsed** request body; the webhook route must bypass the JSON body parser.

### Claude's Discretion
- HTTP status for the gate rejection (402 vs 403) and the error body shape the frontend keys on.
- `Subscription` field list, and whether status is a Prisma enum or a mirrored Stripe string.
- How `stripeCustomerId` is attached to a `User` (field on `User` vs on `Subscription`), and when the Customer is created (first checkout vs first login).
- Webhook idempotency mechanism and the exact event set beyond the three named in D-12.
- `rawBody` wiring in `main.ts` for signature verification — note the current bootstrap is a bare `NestFactory.create(AppModule)` with only CORS; the webhook route must not be body-parsed before verification, and must not sit behind `JwtAuthGuard`.
- Plan card feature wording (D-04).
- Whether `/billing` reuses the `/settings` page skeleton from Phase 3.1.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project decisions and boundaries
- `.planning/ROADMAP.md` § "Phase 4: Subscriptions & Payments" — goal + 4 success criteria
- `.planning/PROJECT.md` § Requirements/Active — REQ-SUBSCRIPTION, REQ-PAYMENTS, REQ-ACCESS-GATING; § Out of Scope — Paddle rejected, Stripe is the v1 provider
- `.planning/phases/03.1-landing-auth-ui/03.1-CONTEXT.md` — **read before touching any UI.** D-01 (design/ is visual-only), D-03/D-04 (sidebar contract this phase amends), D-06 (badge + usage-card explicitly deferred here), D-07 (no dark mode), D-08 (English UI), D-10 (link contract this phase amends)
- `.planning/phases/03.1-landing-auth-ui/03.1-UI-SPEC.md` — locked design contract: tokens, components, Link Contract table. Phase 4's amendments (D-05, D-07) must be reflected there, not silently diverged from.

### Design sources (visual reference only — see D-01)
- `design/landing.html` § `#pricing` — the three-card grid being collapsed to one
- `design/dashboard.html` — sidebar + the `Family plan` badge markup returning via D-08
- `design/styles.css` — the design system

### Codebase map
- `.planning/codebase/ARCHITECTURE.md` — module layout, guard/controller/service layering, error-handling tiers
- `.planning/codebase/INTEGRATIONS.md` — env var conventions and secret locations. **Caveat: its "Migrations: `prisma/migrations/`" claim is false** (see D-20), and its "Outgoing webhooks: None" line is what this phase changes.
- `.planning/codebase/CONVENTIONS.md` — naming, import order, error handling, TS strict mode

### Superseded — do NOT use for planning
- `docs/phase-*.md`, root `ROADMAP.md`, `DRAFT.md`, `flow/`, `stream-2-plan.md`, `stream2.md`, `take.md` — template-centric product

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `backend/src/auth/guards/jwt-auth.guard.ts` + `roles.guard.ts` — `RolesGuard` already exists and is the pattern to copy for `SubscriptionGuard`; `Role.ADMIN` is already carried in the JWT payload by `jwt.strategy.ts:validate()`, which is what makes D-17 free.
- `backend/src/prisma/prisma.service.ts` — global; the billing module injects it like every other module.
- `ConfigModule` is global (`app.module.ts`) — `STRIPE_*` vars read via `ConfigService`, same as `OPENROUTER_API_KEY`. Use `getOrThrow` for required secrets, as `jwt.strategy.ts` does.
- `frontend/src/lib/auth.ts` — `fetchWithAuth()` covers every billing call; no new HTTP plumbing.

### Established Patterns
- Controllers are thin, guard at the class level, services hold logic. `BooksController` and `GenerationController` are **both** `@Controller('books')` with class-level `@UseGuards(JwtAuthGuard)` — the gate lands as a **method-level** guard on `POST /books` and `GET /books/:id/stream` to avoid catching the read endpoints (D-15).
- No global `ValidationPipe`; DTOs are plain exported interfaces (`CreateBookDto` in `books.service.ts`), validated ad-hoc in services.
- No `prisma/migrations/` directory (D-20). Seeding runs through `prisma/seed.ts` via `prisma.config.ts`.
- Frontend auth is client-side `localStorage` (`getTokens()` in `useEffect`); there is no server session. Billing pages cannot rely on server-side auth, and the success page runs as a client component.

### Integration Points
- `backend/src/main.ts` — bare `NestFactory.create(AppModule)` + CORS. Needs `rawBody` for Stripe signature verification. **This is the only global-bootstrap change in the phase** — everything else is additive modules.
- `backend/src/app.module.ts` — register `BillingModule` alongside the existing modules.
- `backend/prisma/schema.prisma` — `User` gains the subscription relation; `Book` is untouched (D-16).
- `backend/src/books/books.controller.ts:33` (`create`) and `backend/src/generation/generation.controller.ts:12` (`stream`) — the two gate sites.
- `frontend/src/lib/sse.ts` — `streamSse()` calls the stream with `fetch` + an `Authorization` header, **not `EventSource`**. A normal Nest guard therefore works on the SSE route with no query-token workaround. But `streamSse()` currently throws a bare `SSE failed: ${res.status}` — the gate rejection needs to surface as the CTA state (D-09), not a generic stream error.
- The `Billing` sidebar item and the plan badge attach to the shell Phase 3.1 builds — a real ordering dependency between the two phases' frontend work.

</code_context>

<specifics>
## Specific Ideas

- The owner's line through every decision, inherited from Phase 3.1 and reapplied here: **do not render UI that has nothing behind it.** It is why `#pricing` collapses to one card (D-01), why the `usage-card` stays dead (D-08), and why `Billing` returns to the sidebar only now that it resolves to a real page (D-07).
- Stripe test mode explicitly means the **sandbox**, not "production with test keys" — the phase is done when the test-card flow works end to end, not when it is deployable.
- Verification is expected to run through the Stripe CLI (`stripe listen --forward-to localhost:3005/billing/webhook`) with card `4242 4242 4242 4242`: no subscription → `POST /books` rejected; after checkout → accepted; after cancelling in the Customer Portal → rejected again. That last leg is what makes D-18 load-bearing rather than a convenience.

</specifics>

<deferred>
## Deferred Ideas

- **Usage quotas / free tier / per-book pricing** — the mockup's Free Trial tier, the "$19 per single book" line, and the `usage-card` all imply a usage counter that neither the schema nor this phase's plan has. Needs a product decision on limits first; would then need a counter model.
- **Gift / one-off purchases** — the mockup's $29 Gift tier is a one-time payment plus a share link. Payment mode differs from subscriptions and the share link depends on Phase 6.
- **The features the pricing card used to promise** — print-ready PDFs (Phase 8), multi-character books (no phase; schema change), page regeneration (Phase 7), gift links (Phase 6). They can return to the plan card as each ships.
- **Live-mode Stripe** — real keys, webhook endpoint registration on the prod server, tax/VAT. Sandbox-only is a fixed boundary of this phase.
- **Dunning / payment-failure emails** — `invoice.payment_failed` still only flips status via webhook. *(Partially superseded by D-23: email infrastructure now ships in this phase, but carries the receipt email only. Failure, activation, and cancellation emails remain deferred.)*
- **Fixing `INTEGRATIONS.md`'s false migrations claim** — codebase-map accuracy, not phase work. Worth a docs pass.

</deferred>

---

*Phase: 4-subscriptions-payments*
*Context gathered: 2026-07-17*
