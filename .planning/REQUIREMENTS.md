# Requirements: StoryCraft

**Defined:** 2026-06-19 (reconstructed from the live codebase map in `.planning/codebase/`)
**Core Value:** A parent can turn a free-form idea plus reusable characters into a personalized, illustrated children's story that generates live, page by page.

Requirement IDs are stable handles for traceability between PROJECT.md, ROADMAP.md, and phase plans. Validated requirements are implemented in the codebase (verified 2026-06-19). Active requirements are remaining MVP work. Future requirements are not-yet-built product direction from `flow/flow.md`.

---

## v1 — MVP

### Validated (implemented, Phases 0–3)

#### REQ-STACK — Locked technology stack
- **Category**: STACK
- **Description**: Nest.js 11 (backend), Next.js 16 (frontend), Prisma 6 + PostgreSQL 16, Redis 7 + BullMQ, S3/MinIO storage, Docker Compose local; AI via OpenRouter (`openai/gpt-4o-mini` text, `google/gemini-2.5-flash-image` images).
- **Acceptance**: System runs on this stack. (Validated — Phase 0–3)

#### REQ-INFRA — Infrastructure foundation
- **Category**: INFRA
- **Description**: Monorepo (backend/ + frontend/); docker-compose for PostgreSQL/Redis/MinIO; Prisma connected; BullMQ wired via Redis.
- **Acceptance**: Local environment boots all services; Prisma migrates; BullMQ accepts jobs. (Validated — Phase 0)

#### REQ-AUTH — Google authentication with JWT
- **Category**: AUTH
- **Description**: Parents sign in with Google OAuth (Passport). JWT access (15m) + refresh (7d); refresh endpoint reissues pairs.
- **Acceptance**: A user signs in with Google and receives a working access/refresh token pair. (Validated — Phase 1)

#### REQ-CHARACTERS — Reusable characters
- **Category**: CONTENT
- **Description**: A user can CRUD Characters (name, personality, catchphrase, appearance, style, portrait stored in S3) linked to their account; portraits feed illustration generation.
- **Acceptance**: A signed-in user can create/list characters at `/characters`; portraits upload to S3. (Validated — Phase 2)

#### REQ-STORYTYPES — Story type catalog
- **Category**: CONTENT
- **Description**: A seeded StoryType catalog (key, title, description, systemPromptHint) selectable during creation and injected as a generation system-prompt hint.
- **Acceptance**: Story types are listed via `GET /story-types` and applied during generation. (Validated — Phase 2)

#### REQ-STORY-CREATE — Free-form story creation
- **Category**: CONTENT
- **Description**: At `/create`, a user writes a free-form `prompt`, selects a character and story type, and sets language, reader age range, writing style, and length; a Book is created in DRAFT.
- **Acceptance**: Submitting `/create` creates a Book (status DRAFT) and routes to the streaming view. (Validated — Phase 3)

#### REQ-STREAM-GEN — Streaming AI generation
- **Category**: AI
- **Description**: `GET /books/:id/stream` (SSE) streams story text paragraph-by-paragraph (OpenRouter `openai/gpt-4o-mini`); illustrations generate asynchronously (BullMQ + `google/gemini-2.5-flash-image`) and stream in via Redis PubSub; status moves DRAFT → GENERATING → READY/FAILED.
- **Acceptance**: A user opens a DRAFT book, watches paragraphs and illustrations appear live, and the book reaches READY. (Validated — Phase 3)

#### REQ-STORAGE — S3/MinIO file storage
- **Category**: INFRA
- **Description**: An S3 module stores/serves character portraits and generated illustrations via signed URLs.
- **Acceptance**: Portraits and illustrations are stored in and served from S3/MinIO. (Validated — Phase 2–3)

### Active (remaining MVP work)

#### REQ-LANDING — Landing page and unified app UI
- **Category**: UI
- **Phase**: Phase 3.1
- **Description**: The `design/` mockups are ported into the frontend: `design/landing.html` renders as a static page at `/`; `/login` is restyled and keeps driving the existing Google OAuth (REQ-AUTH); the personal cabinet matches `design/dashboard.html`; a shared sidebar + topbar shell wraps every authenticated route (`/characters`, `/characters/new`, `/create`, `/stories`, `/stories/[id]`, `/settings`) so navigation between sections is reachable from each; `design/styles.css` is the single design system (no dark mode); no dead links (`/terms` + `/privacy` exist; unbacked links and elements are removed).
- **Constraint**: UI-first — no schema changes, no new API endpoints, no new auth logic. **One authorized exception** (product owner, 2026-07-17, Phase 3.1 plan 01 `identity-source: option-b`): `AuthController.getMe` is widened to read the `User` row and return `{ id, email, name, avatar, role }` instead of the JWT payload, because the topbar avatar, the greeting, and `/settings` have no identity data without it. No route, guard, schema, or token-flow change accompanies it. `design/` is authoritative for visual language only, never for entities, fields, or information architecture (its mockups model the superseded REQ-TEMPLATES product).
- **Acceptance**: A visitor lands on `/`, signs in via `/login` → Google, and can reach every section of the app from the sidebar on any authenticated page; every rendered link resolves and every rendered element is backed by real data.

#### REQ-SUBSCRIPTION — Subscription data model
- **Category**: BILLING
- **Phase**: Phase 4
- **Description**: A Prisma Subscription entity persists plan, status, and period dates, linked to a User.
- **Acceptance**: A user's subscription state (plan/status/dates) is stored and queryable.

#### REQ-PAYMENTS — Stripe payments (test mode)
- **Category**: BILLING
- **Phase**: Phase 4
- **Description**: Integrate Stripe (test mode): plan selection and checkout from the frontend; webhook handling that creates/updates subscription state on payment events.
- **Acceptance**: A user selects a plan, completes Stripe test checkout, and the resulting webhook activates their subscription.

#### REQ-ACCESS-GATING — Subscription-based access gating
- **Category**: BILLING
- **Phase**: Phase 4
- **Description**: Gate AI story generation — book creation (`POST /books`) and streaming generation (`GET /books/:id/stream`) — behind an active subscription.
- **Acceptance**: A user without an active subscription cannot create or stream-generate a book; after subscribing, access is granted.

---

## v2 — Future product direction (from flow/flow.md, not yet built)

Not required for v1. Scheduled as Phases 5–8 in ROADMAP.md. Acceptance criteria refined when each phase is planned.

#### REQ-MENTIONS — @-mention characters in the prompt
- **Category**: AUTHORING (future)
- **Description**: At `/create`, users @-mention saved characters inline in the free-form prompt to bind them into the story.

#### REQ-PROMPT-ENHANCE — "Make it super" prompt enhancement
- **Category**: AUTHORING (future)
- **Description**: A one-click enhancement that rewrites/expands the user's idea before generation.

#### REQ-REACTIONS — Story reactions & sharing
- **Category**: ENGAGEMENT (future)
- **Description**: Finished stories support reactions: like, dislike, share, bookmark, print, report.

#### REQ-STORY-EDITOR — AI story editor
- **Category**: AUTHORING (future)
- **Description**: An AI-assisted editor to revise a finished story.

#### REQ-STORY-DISCOVERY — In-story character discovery
- **Category**: AUTHORING (future)
- **Description**: New characters appearing in the generated text can be saved into the user's character library.

#### REQ-PDF — PDF export & download
- **Category**: DELIVERY (future)
- **Description**: Render a READY book to a downloadable PDF (persist `Book.pdfUrl`), with preview and download in the frontend.

---

## Out of Scope

- **REQ-RATINGS** — Ratings for books/characters. Post-MVP engagement; not needed to validate core value.
- **REQ-REFERRAL** — Referral program. Post-MVP growth; explicitly optional.
- **REQ-PADDLE** — Paddle as alternative payment provider. Stripe is the v1 provider.
- **REQ-TEMPLATES** — Template-centric authoring (fixed Templates, child profiles). Never built; superseded by character-centric free-form prompts.

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| REQ-STACK | Phase 0–3 | Validated |
| REQ-INFRA | Phase 0 | Validated |
| REQ-AUTH | Phase 1 | Validated |
| REQ-CHARACTERS | Phase 2 | Validated |
| REQ-STORYTYPES | Phase 2 | Validated |
| REQ-STORY-CREATE | Phase 3 | Validated |
| REQ-STREAM-GEN | Phase 3 | Validated |
| REQ-STORAGE | Phase 2–3 | Validated |
| REQ-LANDING | Phase 3.1 | Active |
| REQ-SUBSCRIPTION | Phase 4 | Active |
| REQ-PAYMENTS | Phase 4 | Active |
| REQ-ACCESS-GATING | Phase 4 | Active |
| REQ-MENTIONS | Phase 5 | Future |
| REQ-PROMPT-ENHANCE | Phase 5 | Future |
| REQ-REACTIONS | Phase 6 | Future |
| REQ-STORY-EDITOR | Phase 7 | Future |
| REQ-STORY-DISCOVERY | Phase 7 | Future |
| REQ-PDF | Phase 8 | Future |
| REQ-RATINGS | — | Out of Scope |
| REQ-REFERRAL | — | Out of Scope |
| REQ-PADDLE | — | Out of Scope |
| REQ-TEMPLATES | — | Out of Scope |

**Coverage:** All 4 active v1 requirements mapped to exactly one phase (Phase 3.1: 1, Phase 4: 3). All 8 validated requirements mapped to completed phases. No orphans.

---
*Requirements defined: 2026-06-19*
*Last updated: 2026-07-17 — added REQ-LANDING (Phase 3.1), promised by ROADMAP.md as "to be added at plan time"*
