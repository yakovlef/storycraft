# Requirements: StoryCraft

Requirement IDs are stable handles used for traceability between PROJECT.md, ROADMAP.md, and phase plans. Validated requirements are already implemented in the codebase (Phases 0–3, brownfield). Active requirements are remaining MVP work. Future requirements describe the confirmed post-MVP product direction from `flow/flow.md`.

Source intel: `.planning/intel/` (SYNTHESIS, requirements, decisions, constraints, context) and `.planning/INGEST-CONFLICTS.md`.

---

## v1 — MVP

### Validated (implemented, Phases 0–3)

#### REQ-STACK — Locked technology stack
- **Category**: STACK
- **Description**: The system is built on Nest.js 11 (backend), Next.js 16 (frontend), Prisma 6 + PostgreSQL 16, Redis 7 + BullMQ, S3/MinIO storage, Docker Compose locally, deployed via Dokploy; AI via OpenAI gpt-4o-mini (text) + DALL-E 3 (images).
- **Acceptance**: System runs on this stack. (Validated — Phase 0–3)

#### REQ-INFRA — Infrastructure foundation
- **Category**: INFRA
- **Description**: Monorepo with backend/ and frontend/; docker-compose for PostgreSQL/Redis/MinIO; Prisma connected to PostgreSQL; BullMQ wired via Redis; multi-stage Dockerfiles; Dokploy deploy target.
- **Acceptance**: Local environment boots all services; Prisma migrates; a BullMQ queue accepts jobs. (Validated — Phase 0)

#### REQ-AUTH — Google authentication with JWT
- **Category**: AUTH
- **Description**: Parents sign in with Google OAuth (Passport). Sessions use JWT access (15 min) + refresh (7 days) tokens; refresh endpoint issues new pairs.
- **Acceptance**: A user signs in with Google and receives a working access/refresh token pair; /auth/me returns the user. (Validated — Phase 1)

#### REQ-CHILDREN — Child profiles
- **Category**: AUTH
- **Description**: A parent can create, read, update, and delete child profiles (name, age?, gender?, interests[]) linked one-to-many to the parent.
- **Acceptance**: A signed-in user can CRUD their children via /children endpoints and the profile UI. (Validated — Phase 1)

#### REQ-TEMPLATES — Admin template management
- **Category**: CONTENT
- **Description**: Admins manage book Templates (title, description, cover, style, page count, publish state) and TemplatePages (page number, text/image prompts, layout) behind RolesGuard.
- **Acceptance**: An ADMIN can CRUD templates, pages, and covers; published templates appear in the public catalog. (Validated — Phase 2)

#### REQ-BOOKS — Book creation from templates
- **Category**: CONTENT
- **Description**: A parent browses the public template catalog, customizes (childName, style), and creates a Book with BookPages. Frontend provides catalog, customize, and book pages.
- **Acceptance**: A user picks a template, sets child name + style, and a Book is created in DRAFT status with pages. (Validated — Phase 2)

#### REQ-STORAGE — S3/MinIO file storage
- **Category**: INFRA
- **Description**: An S3 module (@aws-sdk/client-s3, forcePathStyle) stores and retrieves files in MinIO/S3 using {folder}/{uuid} keys.
- **Acceptance**: Uploaded covers and generated images are stored in and served from S3/MinIO. (Validated — Phase 2)

#### REQ-AIGEN — AI content generation
- **Category**: AI
- **Description**: An AiService generates per-page text (gpt-4o-mini) and illustrations (DALL-E 3) for a Book. A BullMQ "generation" queue runs generation asynchronously with progress; frontend triggers generation and polls job status.
- **Acceptance**: A user triggers generation on a Book; pages receive AI text + images; status moves DRAFT → GENERATING → READY (or FAILED) with a progress bar. (Validated — Phase 3)

### Active (remaining MVP work)

#### REQ-PDF — PDF generation and download
- **Category**: PDF
- **Phase**: Phase 4
- **Description**: Render a READY book's pages to a PDF (Puppeteer), run the render as a BullMQ job, save the PDF to S3, and expose a download link plus a preview in the frontend.
- **Acceptance**: A user with a READY book can generate a PDF, preview it, and download a correct file; pdfUrl is persisted on the Book.

#### REQ-SUBSCRIPTION — Subscription data model
- **Category**: BILLING
- **Phase**: Phase 5
- **Description**: A Prisma Subscription entity persists plan, status, and period dates, linked to a User.
- **Acceptance**: A user's subscription state (plan/status/dates) is stored and queryable.

#### REQ-PAYMENTS — Stripe payments (test mode)
- **Category**: BILLING
- **Phase**: Phase 5
- **Description**: Integrate Stripe (test mode): plan selection and checkout from the frontend, and webhook handling that creates/updates subscription state on payment events.
- **Acceptance**: A user selects a plan, completes Stripe test checkout, and the resulting webhook activates their subscription.

#### REQ-ACCESS-GATING — Subscription-based access gating
- **Category**: BILLING
- **Phase**: Phase 5
- **Description**: Gate AI generation and PDF download behind an active subscription.
- **Acceptance**: A user without an active subscription is blocked from generation/download; after subscribing, access is granted.

---

## v2 — Future product direction (from flow/flow.md)

Confirmed by the user as the intended future product. Not required for v1. Scheduled as the v2.0 milestone in ROADMAP.md (Phases 6–9). IDs reserved for traceability; acceptance criteria will be refined when the milestone is planned.

#### REQ-CHARACTER — Character creation
- **Category**: AUTHORING (future)
- **Description**: Users create reusable Characters with name, personality, catchphrase, appearance description, and a choice of multiple art styles; characters are saved to a characters page and reused across stories.

#### REQ-STORY-CREATE — Free-form story creation
- **Category**: AUTHORING (future)
- **Description**: At /create, users write a free-form story idea, @-mention their characters, optionally run "Make it super" prompt enhancement, and set options (language, story type, reader age, writing style, length).

#### REQ-STORY-STREAM — Paragraph-by-paragraph streaming
- **Category**: AUTHORING (future)
- **Description**: At /streamingStory, the story streams paragraph-by-paragraph with illustration placeholders replaced by finished images as they render (replacing batch generation + polling).

#### REQ-STORY-DISCOVERY — In-story discovery & editing
- **Category**: AUTHORING (future)
- **Description**: New characters discovered in the generated text can be added to the user's world; an AI story editor allows revising the finished story.

#### REQ-REACTIONS — Story reactions & sharing
- **Category**: ENGAGEMENT (future)
- **Description**: Finished stories support reactions: like, dislike, share, bookmark, print, report; author byline and publish date.

---

## Out of Scope

- **REQ-RATINGS** — Ratings for books/templates. Post-MVP engagement; not needed to validate core value.
- **REQ-REFERRAL** — Referral program. Post-MVP growth; explicitly optional in source.
- **REQ-PADDLE** — Paddle as alternative payment provider. Stripe is the v1 provider; avoid two integrations before validating one.

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| REQ-STACK | Phase 0–3 | Validated |
| REQ-INFRA | Phase 0 | Validated |
| REQ-AUTH | Phase 1 | Validated |
| REQ-CHILDREN | Phase 1 | Validated |
| REQ-TEMPLATES | Phase 2 | Validated |
| REQ-BOOKS | Phase 2 | Validated |
| REQ-STORAGE | Phase 2 | Validated |
| REQ-AIGEN | Phase 3 | Validated |
| REQ-PDF | Phase 4 | Active |
| REQ-SUBSCRIPTION | Phase 5 | Active |
| REQ-PAYMENTS | Phase 5 | Active |
| REQ-ACCESS-GATING | Phase 5 | Active |
| REQ-CHARACTER | Phase 6 (v2.0) | Future |
| REQ-STORY-CREATE | Phase 7 (v2.0) | Future |
| REQ-STORY-STREAM | Phase 8 (v2.0) | Future |
| REQ-STORY-DISCOVERY | Phase 9 (v2.0) | Future |
| REQ-REACTIONS | Phase 9 (v2.0) | Future |
| REQ-RATINGS | — | Out of Scope |
| REQ-REFERRAL | — | Out of Scope |
| REQ-PADDLE | — | Out of Scope |

**Coverage:** All 4 active v1 requirements mapped to exactly one phase (Phase 4: 1, Phase 5: 3). All 8 validated requirements mapped to completed phases. No orphans.
