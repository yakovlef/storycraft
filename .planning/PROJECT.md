# StoryCraft

## What This Is

StoryCraft is a SaaS that generates personalized, illustrated children's books delivered as PDFs. It is built for parents who want customized, engaging stories tailored to their own children. Today the product is template-centric: a parent picks a template, customizes the child's name and art style, and the system generates per-page text and illustrations via AI.

## Core Value

A parent can turn a template into a finished, personalized, illustrated children's book (PDF export is the eventual delivery format, currently deferred).

## Business Context

- **Customer**: Parents who want personalized stories for their children.
- **Revenue model**: Recurring subscription (Stripe), gating AI generation and PDF download.
- **Success metric**: Number of paying subscribers who generate and download personalized books.
- **Strategy notes**: `flow/flow.md` describes the confirmed future product direction (character-centric, streaming authoring) — see Out of Scope / future milestone.

## Requirements

### Validated

<!-- Shipped and confirmed working in the codebase (Phases 0–3). -->

- ✓ REQ-STACK — Locked stack: Nest.js backend, Next.js frontend, Prisma + PostgreSQL, Redis + BullMQ, S3/MinIO storage, Docker Compose local, Dokploy deploy, OpenAI gpt-4o-mini + DALL-E 3 — Phase 0–3
- ✓ REQ-INFRA — Monorepo, docker-compose (PostgreSQL/Redis/MinIO), Prisma, BullMQ wired — Phase 0
- ✓ REQ-AUTH — Google OAuth via Passport, JWT access + refresh tokens — Phase 1
- ✓ REQ-CHILDREN — Child profiles (CRUD) linked to a parent (one-to-many) — Phase 1
- ✓ REQ-TEMPLATES — Admin template CRUD (structure, pages, cover) behind RolesGuard — Phase 2
- ✓ REQ-BOOKS — User flow: pick template → customize (childName, style) → create Book; catalog/customize/book frontend — Phase 2
- ✓ REQ-STORAGE — S3/MinIO module for file upload and retrieval — Phase 2
- ✓ REQ-AIGEN — AI generation of per-page text (gpt-4o-mini) and images (DALL-E 3) via BullMQ "generation" queue with progress polling — Phase 3

### Active

<!-- Current scope. Remaining MVP work. -->

- [ ] REQ-SUBSCRIPTION — Subscription data model (plan/status/dates) persisted via Prisma — Phase 4
- [ ] REQ-PAYMENTS — Stripe integration (test mode) with checkout and webhook handling — Phase 4
- [ ] REQ-ACCESS-GATING — Gate AI generation behind an active subscription — Phase 4

### Out of Scope

<!-- Explicit boundaries with reasoning. -->

- **Deferred:** PDF generation and download (REQ-PDF — Puppeteer render → BullMQ → S3 → download link + preview). Deferred at user request (2026-06-19); not part of the current MVP scope. Still a tracked requirement (see REQUIREMENTS.md ## Deferred), to be revisited later — not abandoned.
- Character-centric authoring (Characters with name/personality/catchphrase/appearance, multiple art styles), free-form story creation at /create with @-mentions and "Make it super", paragraph-by-paragraph streaming at /streamingStory, in-story new-character discovery, AI story editor, reactions (like/dislike/share/bookmark/print/report) — these are the confirmed **future product direction** captured in `flow/flow.md` and scheduled as a post-MVP milestone (see ROADMAP.md v2.0). Deferred so the current template-centric MVP can ship and validate monetization first.
- Ratings for books/templates — post-MVP engagement feature; not required to validate core value.
- Referral program — post-MVP growth feature; explicitly optional in source.
- Paddle as an alternative payment provider — Stripe is the chosen v1 provider; Paddle is a later option to avoid building two integrations before validating one.

## Context

- **Brownfield project.** The repository already contains a working implementation of Phases 0–3. Roadmap reflects actual completion status, not future work, for those phases.
- Current architecture is template-centric: Template/TemplatePage define structure; a Book (with childName + style) is generated from a Template into BookPages.
- Domain entities implemented: User, Child, Template, TemplatePage, Book, BookPage. Generation jobs run via BullMQ/Redis (no DB jobs table).
- `flow/flow.md` describes a divergent, character-centric, streaming authoring product. The user has confirmed this is the intended future product, not stale — it is captured as a future milestone, not current v1 scope.
- AI text generation currently uses a Russian children's-writer system prompt (gpt-4o-mini); images are DALL-E 3 1024x1024 PNG, "safe for children".

## Constraints

- **Tech stack**: Nest.js 11 (backend), Next.js 16 (frontend), Prisma 6 + PostgreSQL 16, Redis 7 + BullMQ, S3/MinIO storage — Already implemented and locked; all new work must fit this stack.
- **Architecture**: PrismaModule, S3 module, and AiModule are @Global; BullMQ wired in AppModule via BullModule.forRoot — Established conventions new modules must follow.
- **Infrastructure**: Local env via docker-compose (PostgreSQL :5432, Redis :6379, MinIO :9000/:9001); multi-stage Dockerfiles; frontend output "standalone"; deploy via Dokploy — Locked deployment target.
- **AI provider**: OpenAI gpt-4o-mini (text) + DALL-E 3 (images) — Locked generation providers.
- **Auth**: Google OAuth via Passport + JWT (access 15 min, refresh 7 days) — Established auth model; new protected endpoints use JwtAuthGuard / RolesGuard.
- **Payments**: Stripe in test mode for v1 — Chosen provider; webhook-driven subscription state.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| PostgreSQL as primary datastore | Relational domain (users, templates, books, pages) | ✓ Good — in use Phases 0–3 |
| Redis + BullMQ for generation jobs | Async AI generation with progress, no DB jobs table | ✓ Good — in use Phase 3 |
| S3/MinIO for file storage | S3-compatible local (MinIO) and prod | ✓ Good — in use Phase 2–3 |
| Google OAuth + JWT for auth | Simple parent sign-in, no password management | ✓ Good — in use Phase 1 |
| OpenAI gpt-4o-mini + DALL-E 3 | Cost-effective text + image generation | ✓ Good — in use Phase 3 |
| Stripe (test mode) for v1 payments | Single mature provider; Paddle deferred | — Pending — Phase 5 |
| Defer character-centric authoring (flow.md) to v2 | Ship and validate template MVP + monetization first | — Pending — v2.0 milestone |
| Defer PDF generation (REQ-PDF) out of current scope | User deprioritized PDF for now; focus next phase on Stripe monetization | — Pending — revisit later |

---
*Last updated: 2026-06-19 after brownfield ingest, then PDF (REQ-PDF) deferred and phases renumbered (Phases 0–3 validated; Phase 4 Stripe active; flow.md as v2.0 Phases 5–8).*
