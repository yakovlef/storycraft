# API Coverage — Stripe + Resend (Phase 4)

> Full coverage by default. Opt-outs are explicit, reasoned decisions.
> Sources: `04-CONTEXT.md` (D-01…D-26 + Deferred Ideas), `04-RESEARCH.md` (Standard Stack, Don't Hand-Roll, Common Pitfalls).

## Stripe

| capability | decision | reason |
|---|---|---|
| Checkout Sessions — create (`checkout.sessions.create`) | INTEGRATE | |
| Checkout Sessions — retrieve for return-sync (`checkout.sessions.retrieve`, `expand: ['subscription']`) | INTEGRATE | |
| Customers — reuse an existing `stripeCustomerId` on repeat checkout | INTEGRATE | |
| Subscriptions — retrieve (`subscriptions.retrieve`) | INTEGRATE | |
| Webhook signature verification (`webhooks.constructEvent`) | INTEGRATE | |
| Webhook event `checkout.session.completed` | INTEGRATE | |
| Webhook event `customer.subscription.updated` | INTEGRATE | |
| Webhook event `customer.subscription.deleted` | INTEGRATE | |
| Webhook event `invoice.paid` | INTEGRATE | |
| Webhook event `invoice.payment_failed` | INTEGRATE | |
| Billing Portal Sessions — create (`billingPortal.sessions.create`) | INTEGRATE | |
| Products / Prices — API-managed creation | OPT-OUT | D-03: Product + $5/mo Price are created by hand in the test Dashboard; the backend only reads `STRIPE_PRICE_ID`. |
| Billing Portal Configurations — API-managed | OPT-OUT | Same Dashboard-first convention as D-03; a one-time manual Portal configuration (RESEARCH Pitfall 8). |
| Payment Intents / Elements — in-app card capture | OPT-OUT | Hosted Checkout keeps card data out of this app entirely and out of PCI scope (RESEARCH Alternatives Considered). |
| Invoices API — live `invoices.list` / `invoices.retrieve` on page render | OPT-OUT | D-22 explicitly rejects proxying Stripe's copy; payment history is persisted locally so page rendering does not depend on Stripe availability. |
| Coupons / Promotion codes | OPT-OUT | No discounts exist in the single-plan offering (D-01/D-02). |
| Trials (`trial_period_days`) | OPT-OUT | No free tier — the mockup's trial tier is a Deferred Idea pending a product decision on limits. |
| Usage-based / metered billing | OPT-OUT | Deferred Idea: the plan is unlimited, so there is nothing to meter (D-08). |
| One-off payments (`mode: 'payment'`) / gift purchases | OPT-OUT | Deferred Idea: different payment mode and depends on Phase 6 share links. |
| Subscription schedules, proration, plan changes | OPT-OUT | Exactly one plan exists (D-01) — there is no second plan to change to. |
| Stripe Tax / VAT | OPT-OUT | Deferred Idea: sandbox-only phase, no tax handling. |
| Dunning / Smart Retries / recovery emails | OPT-OUT | Deferred Idea: `invoice.payment_failed` only flips status and records a failed row (D-26); no failure email ships (D-23). |
| Live-mode keys + Dashboard-registered webhook endpoint | OPT-OUT | Deferred Idea: this phase is Stripe **sandbox** only; local delivery runs through `stripe listen`. |
| Stripe-sent customer emails (receipts from Stripe) | OPT-OUT | D-25: Stripe does not deliver customer email from a sandbox; our own Resend receipt (D-23) is the only verifiable path in test mode. |
| Refunds | OPT-OUT | No in-app refund surface this phase; handled ad-hoc from the Dashboard. |
| Connect / multi-account | OPT-OUT | Single merchant account; no platform or marketplace model exists. |
| Radar / fraud rules | OPT-OUT | Test mode only — no real charges to score. |
| Idempotency keys on outbound API calls | OPT-OUT | Creating a Checkout Session twice is harmless (only a completed session produces a subscription); inbound idempotency, which does matter, is covered by the `stripeSubscriptionId` / `stripeInvoiceId` unique constraints. |

## Resend

| capability | decision | reason |
|---|---|---|
| `emails.send` — transactional send | INTEGRATE | |
| Credential-free fallback (log the rendered email when `RESEND_API_KEY` is absent) | INTEGRATE | D-24 — makes the whole billing flow testable without provider credentials. |
| Audiences / Contacts | OPT-OUT | No marketing list exists; this phase sends exactly one transactional email. |
| Broadcasts | OPT-OUT | No bulk or campaign email in scope. |
| Domains API | OPT-OUT | Sender identity is configured in the Resend dashboard, mirroring D-03's Dashboard-first convention for external setup. |
| Resend webhooks (delivery / bounce / complaint events) | OPT-OUT | D-24 makes mail explicitly best-effort — a mail failure must never fail a webhook, so delivery tracking has nothing to act on this phase. |
| React Email / template engine | OPT-OUT | One plain-HTML receipt; a template library is unjustified for a single email (CLAUDE.md §2 minimalism). |
| Batch send | OPT-OUT | One receipt per invoice event — never a batch. |
| Scheduled send | OPT-OUT | The receipt is dispatched inside the `invoice.paid` handler, immediately. |
| Attachments | OPT-OUT | The receipt links to Stripe's hosted invoice; Stripe hosts the PDF, so nothing is attached. |
