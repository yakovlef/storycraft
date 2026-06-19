# StoryCraft

## What This Is

StoryCraft is a SaaS that generates personalized, illustrated children's stories. A parent creates reusable characters, writes a free-form story idea (choosing a story type, language, reader age, writing style, and length), and the system streams the story paragraph-by-paragraph with AI-generated illustrations appearing as each page is written. The product is character-centric and streaming-first — there are no fixed templates.

## Core Value

A parent can turn a free-form idea plus their own reusable characters into a personalized, illustrated children's story that generates live, page by page.

## Business Context

- **Customer**: Parents who want personalized illustrated stories for their children.
- **Revenue model**: Recurring subscription (Stripe) that gates AI story generation.
- **Success metric**: Number of paying subscribers who generate stories.
- **Strategy notes**: Product direction is captured in `flow/flow.md`; the streaming, character-centric core is already built (Phases 0–3).

## Requirements

### Validated

<!-- Shipped and confirmed working in the codebase (verified via .planning/codebase/ map, 2026-06-19). -->

- ✓ REQ-STACK — Locked stack: Nest.js 11 (backend), Next.js 16 (frontend), Prisma 6 + PostgreSQL 16, Redis 7 + BullMQ, S3/MinIO storage, Docker Compose local; AI via OpenRouter (`openai/gpt-4o-mini` text + `google/gemini-2.5-flash-image` images) — Phase 0–3
- ✓ REQ-INFRA — Monorepo, docker-compose (PostgreSQL/Redis/MinIO), Prisma, BullMQ wired — Phase 0
- ✓ REQ-AUTH — Google OAuth via Passport, JWT access (15m) + refresh (7d) tokens — Phase 1
- ✓ REQ-CHARACTERS — Reusable Character CRUD (name, personality, catchphrase, appearance, style, portrait in S3) linked to a user — Phase 2
- ✓ REQ-STORYTYPES — StoryType catalog (seeded; key/title/description/systemPromptHint) used as generation system-prompt hints — Phase 2
- ✓ REQ-STORY-CREATE — Book creation from a free-form `prompt` + selected character + story type + params (language, ageRange, writingStyle, lengthParagraphs) at `/create` — Phase 3
- ✓ REQ-STREAM-GEN — Streaming AI generation: SSE `GET /books/:id/stream` streams text paragraph-by-paragraph; illustrations generated async via BullMQ + Redis PubSub and pushed live; status DRAFT → GENERATING → READY/FAILED — Phase 3
- ✓ REQ-STORAGE — S3/MinIO module for character portraits and generated illustrations (signed URLs) — Phase 2–3

### Active

<!-- Current scope. Remaining MVP work. -->

- [ ] REQ-SUBSCRIPTION — Subscription data model (plan/status/period dates) persisted via Prisma, linked to User — Phase 4
- [ ] REQ-PAYMENTS — Stripe integration (test mode): plan selection, checkout, webhook handling — Phase 4
- [ ] REQ-ACCESS-GATING — Gate AI story generation (book creation + `GET /books/:id/stream`) behind an active subscription — Phase 4

### Out of Scope

<!-- Explicit boundaries with reasoning. -->

- Ratings for books/characters — post-MVP engagement; not needed to validate core value.
- Referral program — post-MVP growth; explicitly optional.
- Paddle as an alternative payment provider — Stripe is the v1 provider; avoid two integrations before validating one.
- Template-centric authoring (fixed Templates/TemplatePage, child profiles) — never built; the product is character-centric with free-form prompts. Not planned.

## Context

- **Brownfield project, planning reconstructed from the live code (2026-06-19).** Earlier root-level docs (`docs/phase-*.md`, root `ROADMAP.md`, May 2026) described a template-centric product that was superseded; the codebase (commits stream 1–4) implements the character-centric, streaming product in `flow/flow.md`. See `.planning/codebase/` for the authoritative map.
- Real domain model (`backend/prisma/schema.prisma`): User, Character, StoryType, Book (free-form `prompt`), BookPage, Illustration, BookIllustration. No Template, no Child model.
- Generation is streaming-first: text via OpenRouter `openai/gpt-4o-mini`, illustrations via `google/gemini-2.5-flash-image` (also through OpenRouter), delivered over SSE with Redis PubSub for async illustration events.
- Several `flow/flow.md` polish features are not yet built: @-mention of characters in the prompt, "Make it super" prompt enhancement, reactions, AI story editor, in-story character discovery. These are future phases.
- `Book.pdfUrl` exists in the schema but no PDF generation is implemented; PDF export is a future phase.

## Constraints

- **Tech stack**: Nest.js 11, Next.js 16, Prisma 6 + PostgreSQL 16, Redis 7 + BullMQ, S3/MinIO — already implemented and locked; new work must fit this stack.
- **AI provider**: OpenRouter via the `openai` SDK with a custom baseURL; text `openai/gpt-4o-mini`, images `google/gemini-2.5-flash-image`. `OPENROUTER_API_KEY` required.
- **Auth**: Google OAuth (Passport) + JWT (access 15m, refresh 7d); protected endpoints use `JwtAuthGuard`, role checks use `RolesGuard`.
- **Generation transport**: SSE streaming with async illustration jobs (BullMQ) and Redis PubSub — new generation-adjacent work must respect this streaming pipeline.
- **Payments**: Stripe in test mode for v1; webhook-driven subscription state.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Character-centric, free-form prompts (no Template model) | More flexible authoring than fixed templates | ✓ Good — in use Phases 2–3 |
| Streaming generation (SSE) + async illustrations (BullMQ/Redis PubSub) | Show story progressively; don't block on slow image gen | ✓ Good — in use Phase 3 |
| AI via OpenRouter (gpt-4o-mini text, gemini-2.5-flash-image) | Single proxy for multiple models, cost-effective | ✓ Good — in use Phase 3 |
| Google OAuth + JWT for auth | Simple parent sign-in, no password management | ✓ Good — in use Phase 1 |
| S3/MinIO for portraits and illustrations | S3-compatible local (MinIO) and prod | ✓ Good — in use Phase 2–3 |
| Stripe (test mode) for v1 payments | Single mature provider; Paddle deferred | — Pending — Phase 4 |
| Defer flow.md polish (@-mentions, Make it super, reactions, editor, discovery) and PDF to later phases | Ship monetization first; polish/delivery after | — Pending — Phases 5–8 |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-19 after codebase map + planning reconciliation (planning rebuilt to match live code: character-centric streaming product; Phases 0–3 validated; Phase 4 Stripe active; flow.md polish + PDF as Phases 5–8).*
