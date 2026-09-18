---
phase: 04-subscriptions-payments
plan: 01
status: complete
completed: 2026-09-18
---

# Plan 04-01 Summary — Billing data model + migration baseline

## What was built

- `stripe@^22.6.2` and `resend@^6.28.1` installed in `backend/package.json`. No NestJS wrapper packages.
- `Subscription` and `Payment` models added to `backend/prisma/schema.prisma`, placed between `BookIllustration` and `enum BookStatus`, following the `Character` model's conventions.
- `User` gained exactly two back-relations: `subscription Subscription?` and `payments Payment[]`. `stripeCustomerId` is not on `User`.
- `backend/prisma/migrations/` now exists with `0_init/` (baseline) and `20260918140538_add_subscription_and_payment/`. The `db push` era is over.

## Checkpoint resolutions

**Task 1 (package legitimacy):** RESEARCH's audit flagged `stripe` and `resend` as suspicious purely on a "latest version published recently" heuristic. Confirmed as a false positive — both are the official first-party SDKs (`stripe/stripe-node`, `resend/resend-node`), names spelled exactly, no scope prefix or lookalike. Approved.

**Task 3 (migration baseline):** Chose `baseline-then-migrate`, which is D-20's stated intent. `DATABASE_URL` was verified to resolve to `localhost:5433/storycraft` — the local dev database — before any migration command ran. The production host named in PROJECT.md was never contacted.

## Deviation from plan (important)

Task 4 Step 2 as written would have forced a database reset.

The plan instructed generating the baseline with `prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma`, i.e. **from the schema file**. But Task 2 had already added `Subscription` and `Payment` to that file. The resulting `0_init` would have described those two tables, `migrate resolve --applied` would have recorded them as already applied, and Step 4 would then have found no delta between migration history and schema — while the live database still lacked both tables. That is drift, and `migrate dev` would have offered to recreate the database, exactly the outcome the plan's own guard forbids.

The baseline was instead generated **from the live database** with `--to-schema-datasource` (flag verified in the installed `prisma@6.19.3` CLI help before use). `0_init/migration.sql` therefore describes the 7 pre-existing tables only, and Step 4 produced the correct two-table delta.

No reset prompt appeared, no `--force-reset` was passed, and the reset subcommand was never invoked.

## Verification

| Check | Result |
|---|---|
| `npx prisma validate` | pass |
| `npx prisma migrate status` | 2 migrations found, database up to date |
| `0_init/migration.sql` | 144 lines, 7 `CREATE TABLE` — Book, BookIllustration, BookPage, Character, Illustration, StoryType, User |
| Delta migration | `CREATE TABLE Subscription` + `CREATE TABLE Payment`, both unique indexes, both `ON DELETE CASCADE` FKs |
| `prisma.subscription` / `prisma.payment` delegates | present |
| `npm run build` | pass |
| `npm test` | 1 suite, 1 test, pass |
| Row counts preserved | Book 4, BookIllustration 24, BookPage 25, Character 3, Illustration 24, StoryType 4, User 1 — identical before and after |

## Notes for later plans

- Local stack (`docker compose`: postgres 5433, redis, minio) had to be started; OrbStack was not running.
- `backend/.env` currently has `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` but **not** `STRIPE_PRICE_ID` or `STRIPE_WEBHOOK_SECRET`. Plan 04-02 needs both, plus the Dashboard setup (Product + $5/mo Price, Customer Portal configuration) and a running `stripe listen`.
