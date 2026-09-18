---
phase: 4
slug: subscriptions-payments
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-08-13
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Seeded from `04-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30 + ts-jest 29 (already installed) |
| **Config file** | Unit: inline `jest` block in `backend/package.json` (`rootDir: "src"`, `testRegex: ".*\.spec\.ts$"`). E2E: `backend/test/jest-e2e.json` (`rootDir: "."`, `testRegex: ".e2e-spec.ts$"`) |
| **Quick run command** | `npm test -- billing` (from `backend/`) |
| **Full suite command** | `npm test && npm run test:e2e` (from `backend/`) |
| **Estimated runtime** | ~30 seconds unit, ~90 seconds with e2e (Docker services must be up) |

---

## Sampling Rate

- **After every task commit:** Run `npx jest <touched-spec-file>` — unit specs mock Prisma and the Stripe SDK, no DB or network needed
- **After every plan wave:** Run `npm test && npm run test:e2e`
- **Before `/gsd-verify-work`:** Full suite green, plus the manual Stripe CLI leg (checkout → generation unblocked → Portal cancel → generation reblocked)
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| *(filled by the planner — one row per task)* | | | | | | | | | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Requirement → Test Map (pre-plan seed)

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| REQ-SUBSCRIPTION | Subscription sync writes correct `status` / `currentPeriodEnd` from a fixture `Stripe.Subscription` (period read from `items.data[0]`, not the removed top-level field) | unit | `npx jest subscription-sync` | ❌ Wave 0 |
| REQ-SUBSCRIPTION | `GET /billing/subscription` returns the caller's own subscription only | e2e | `npm run test:e2e -- billing` | ❌ Wave 0 |
| REQ-PAYMENTS | `POST /billing/checkout` creates a Session with `STRIPE_PRICE_ID` and the caller's `userId` as `client_reference_id` | unit | `npx jest billing.service` | ❌ Wave 0 |
| REQ-PAYMENTS | Webhook with a valid signature activates a subscription; invalid signature → 400 and no DB write | e2e | `npm run test:e2e -- billing.webhook` | ❌ Wave 0 |
| REQ-PAYMENTS | Duplicate `invoice.paid` delivery (same `stripeInvoiceId`) does not create a second `Payment` row | unit | `npx jest payments` | ❌ Wave 0 |
| REQ-PAYMENTS | `invoice.payment_failed` writes a `Payment` row with failed status (D-26) | unit | `npx jest payments` | ❌ Wave 0 |
| REQ-PAYMENTS | Return-sync (`session_id` on redirect) and a later webhook converge on one `Subscription` row (D-11/D-12) | e2e | `npm run test:e2e -- billing.sync` | ❌ Wave 0 |
| REQ-PAYMENTS | Receipt email is dispatched on `invoice.paid`; with no `RESEND_API_KEY` it logs instead of sending, and a mail failure still returns 200 from the webhook (D-24) | unit | `npx jest mail` | ❌ Wave 0 |
| REQ-ACCESS-GATING | `SubscriptionGuard` blocks `POST /books` and `GET /books/:id/stream` for a user with no subscription | unit | `npx jest subscription.guard` | ❌ Wave 0 |
| REQ-ACCESS-GATING | `SubscriptionGuard` lets `Role.ADMIN` through with no subscription (D-17) | unit | `npx jest subscription.guard` | ❌ Wave 0 |
| REQ-ACCESS-GATING | `GET /books`, `GET /books/:id`, `/characters` stay reachable with no subscription (D-15 regression guard) | e2e | `npm run test:e2e -- books` | ❌ Wave 0 |

---

## Wave 0 Requirements

- [ ] `backend/src/billing/subscription-sync.service.spec.ts` — REQ-SUBSCRIPTION
- [ ] `backend/src/billing/billing.service.spec.ts` — REQ-PAYMENTS (checkout + portal session creation)
- [ ] `backend/src/billing/payments.service.spec.ts` — REQ-PAYMENTS (invoice rows, idempotency)
- [ ] `backend/src/billing/guards/subscription.guard.spec.ts` — REQ-ACCESS-GATING
- [ ] `backend/src/mail/mail.service.spec.ts` — receipt dispatch + no-credentials fallback
- [ ] `backend/test/billing.e2e-spec.ts` — webhook signature + return-sync convergence
- [ ] `backend/test/fixtures/stripe-events.ts` — canned `Stripe.Event` payloads for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`
- [ ] No framework install needed — Jest, ts-jest, and supertest are already configured

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Test-mode checkout completes on Stripe's hosted page | REQ-PAYMENTS | Requires a real Stripe-hosted page and a browser; no API surface to assert against | `stripe listen --forward-to localhost:3005/billing/webhook`, click Subscribe on `/billing`, pay with `4242 4242 4242 4242` |
| Product + Price ($5/month, recurring) exist in the test Dashboard and `STRIPE_PRICE_ID` matches | REQ-PAYMENTS | Dashboard-only setup, created by hand per D-03 | Open the test Dashboard, confirm the Price is recurring monthly at $5.00 USD, copy its `price_…` id into `.env` |
| Receipt email actually arrives | REQ-PAYMENTS | Stripe sends no customer email from a sandbox (D-25); delivery depends on Resend and a real inbox | Set `RESEND_API_KEY`, run one test checkout, confirm the receipt lands in the owner's inbox |
| Cancelling in the Customer Portal re-blocks generation | REQ-ACCESS-GATING | Portal is a Stripe-hosted UI | Click Manage subscription → cancel → retry `POST /books` → expect the gate rejection |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
