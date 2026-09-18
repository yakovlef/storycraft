# Phase 4: Subscriptions & Payments - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-17
**Phase:** 4-subscriptions-payments
**Areas discussed:** Pre-discussion framing, Payment entry point, Plan parameters, Checkout return, Post-purchase lifecycle

---

## Pre-discussion framing (asked before the workflow, during codebase analysis)

### Planning order relative to Phase 3.1

| Option | Description | Selected |
|--------|-------------|----------|
| Finish 3.1 first | Plan 4 after the design system lands | |
| Plan 4 in parallel now | Backend does not depend on the UI; pricing page aligned to the design later | ✓ |
| Backend only now | Full plan UI as a separate later phase | |

**User's choice:** Plan 4 in parallel now
**Notes:** Creates a real ordering dependency — the `Billing` sidebar item and plan badge attach to the shell 3.1 builds. Recorded in CONTEXT.md `<code_context>`.

### Prisma migrations

| Option | Description | Selected |
|--------|-------------|----------|
| Introduce migrations | Baseline the current schema, then migrate `Subscription` | ✓ |
| Stay on `db push` | Edit schema, push, as before | |

**User's choice:** Introduce migrations
**Notes:** `prisma/migrations/` does not exist despite `prisma.config.ts` declaring the path and `INTEGRATIONS.md` claiming migrations are in use. Baseline must not assume the prod DB is resettable. → D-20.

### Gating strength

| Option | Description | Selected |
|--------|-------------|----------|
| Hard block with CTA | Endpoints reject; frontend shows a subscribe CTA | ✓ |
| Free limit (N stories) | Needs a usage counter — new model and logic | |
| Stripe trial | Checkout still required, payment deferred | |

**User's choice:** Hard block with CTA
**Notes:** Rejected options both deferred; the free-limit option is why the `usage-card` stays out. → D-09, D-14.

---

## Payment entry point

### Landing `#pricing` (mockup shows 3 tiers, product has 1)

| Option | Description | Selected |
|--------|-------------|----------|
| One real plan | Collapse to a single card with real price and real features | ✓ |
| Keep 3 cards, one working | Others disabled / "coming soon" | |
| Remove `#pricing` | Price shown only inside the cabinet | |

**User's choice:** One real plan
**Notes:** Raised after reading `design/landing.html` — the mockup promises PDF export, 4 characters per book, page regeneration, watermarked previews, and gift links, none of which exist. Same class of defect as Phase 3.1's D-01. → D-01.

### Where billing lives in the cabinet

| Option | Description | Selected |
|--------|-------------|----------|
| `/billing` page + sidebar item | Restores the item 3.1 removed under D-04 | ✓ |
| Section inside `/settings` | No new page, no new nav item | |
| Only the block screen on `/create` | Subscription offered only at rejection | |

**User's choice:** `/billing` page + sidebar item
**Notes:** Amends 3.1's D-03 (four-item sidebar) and D-10 (`#pricing` CTAs → `/login`). → D-05, D-06, D-07.

### Shell elements deferred by 3.1's D-06

| Option | Description | Selected |
|--------|-------------|----------|
| Plan badge only | Badge has real data behind it; nothing to count for a usage card | ✓ |
| Badge + usage-card | Would require a usage counter — scope expansion | |
| Neither | Status visible only on the billing page | |

**User's choice:** Plan badge only
**Notes:** → D-08.

---

## Plan parameters

### Price and interval

| Option | Description | Selected |
|--------|-------------|----------|
| $12/month (mockup figure) | Landing copy and Stripe agree; one Price to change later | ✓ |
| $9/month | Different point; landing copy would need editing | |
| Annual instead of monthly | Changes card copy and lengthens renewal testing | |

**User's choice:** $12/month
**Notes:** → D-02.

### Where Product/Price is created

| Option | Description | Selected |
|--------|-------------|----------|
| By hand in Dashboard, ID in `.env` | Zero code; matches how Google/OpenRouter creds already work | ✓ |
| Script in the repo | Reproducible but extra code for a one-time action | |

**User's choice:** By hand in Dashboard, ID in `.env`
**Notes:** → D-03.

### Plan card copy

| Option | Description | Selected |
|--------|-------------|----------|
| Only what exists | Features derived from the real product; wording is Claude's | ✓ |
| Owner writes the copy | Planner ships a flagged placeholder, as with `/terms` in 3.1 | |

**User's choice:** Only what exists
**Notes:** → D-04; wording moved to Claude's Discretion.

---

## Checkout return

### Closing the webhook race

| Option | Description | Selected |
|--------|-------------|----------|
| Sync on return | Success URL carries `session_id`; backend retrieves it and upserts via the webhook's code path | ✓ |
| Frontend polling | Page polls `GET /billing/subscription` until active | |
| Just a message | "Activating, refresh in a minute" | |

**User's choice:** Sync on return
**Notes:** Race raised proactively — Stripe redirects immediately, `checkout.session.completed` arrives later (worse in sandbox via `stripe listen`). Webhook remains source of truth; return-sync must be idempotent. → D-10, D-11, D-12.

### Success URL

| Option | Description | Selected |
|--------|-------------|----------|
| `/billing` with status | User sees "active until {date}" | ✓ |
| Straight to `/create` | Returns to where the gate hit, but wrong for landing-sourced users | |
| Back where they came from | Needs a return param threaded through checkout | |

**User's choice:** `/billing` with status
**Notes:** → D-13.

### Cancel URL

| Option | Description | Selected |
|--------|-------------|----------|
| Back to `/billing` silently | Backing out is not a failure | ✓ |
| `/billing` with an explanation | Honest but reads as an error | |

**User's choice:** Back to `/billing` silently
**Notes:** → D-13.

---

## Post-purchase lifecycle

### Cancellation and card management

| Option | Description | Selected |
|--------|-------------|----------|
| Stripe Customer Portal | Button → `POST /billing/portal`; cancel/cards/invoices free, changes return as webhooks | ✓ |
| Own cancel button | More UI control, but invoices and cards become our problem | |
| Nothing — status only | Cancel via Stripe Dashboard by hand; leaves the gate's close path untestable | |

**User's choice:** Stripe Customer Portal
**Notes:** Makes the "cancel → gate closes again" verification leg possible. → D-18.

### Books after the subscription ends

| Option | Description | Selected |
|--------|-------------|----------|
| Reading always allowed | Gate only on creation and generation | ✓ |
| Everything locked | Harder monetization, but confiscates paid-for content | |

**User's choice:** Reading always allowed
**Notes:** → D-15.

### Unstreamed `DRAFT` after lapse

| Option | Description | Selected |
|--------|-------------|----------|
| Stream is blocked | Gate evaluates at request time; generation costs OpenRouter tokens | ✓ |
| Allow finishing it | Kinder, but needs a "paid for" flag on `Book` plus logic | |

**User's choice:** Stream is blocked
**Notes:** → D-16; `Book` schema stays untouched.

### Dev bypass

| Option | Description | Selected |
|--------|-------------|----------|
| ADMIN passes the gate | `Role.ADMIN` already exists and rides in the JWT payload, unused | ✓ |
| No bypass | One gate for everyone; test via card 4242 | |
| `.env` flag | `BILLING_ENABLED=false`; a forgotten flag in prod opens generation to everyone | |

**User's choice:** ADMIN passes the gate
**Notes:** → D-17; env-flag option rejected on that risk.

---

## Claude's Discretion

- Gate rejection status code (402 vs 403) and error body shape
- `Subscription` field list; status as Prisma enum vs mirrored Stripe string
- Placement of `stripeCustomerId` and when the Stripe Customer is created
- Webhook idempotency mechanism and the event set beyond the three named
- `rawBody` wiring in `main.ts` for signature verification
- Plan card feature wording
- Whether `/billing` reuses the `/settings` skeleton from Phase 3.1

## Deferred Ideas

- Usage quotas / free tier / per-book pricing (needs a limits decision + a counter model)
- Gift / one-off purchases (different payment mode; share link depends on Phase 6)
- Features the pricing card used to promise: PDFs (Phase 8), multi-character books (no phase), page regeneration (Phase 7), gift links (Phase 6)
- Live-mode Stripe: real keys, prod webhook endpoint, tax/VAT
- Dunning / payment-failure emails (no email infrastructure exists)
- Correcting `INTEGRATIONS.md`'s false "migrations exist" claim (docs pass, not phase work)
