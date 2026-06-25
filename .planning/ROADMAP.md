# Roadmap: StoryCraft

## Overview

StoryCraft turns a free-form idea plus reusable characters into a personalized, illustrated children's story that streams live. The character-centric, streaming foundation is already built and validated (Phases 0–3): infrastructure, Google auth, characters + story types, free-form story creation, and SSE streaming AI generation with async illustrations. The remaining v1 MVP monetizes the product with Stripe subscriptions that gate generation (Phase 4). Later phases add authoring polish, engagement, and PDF delivery from `flow/flow.md` (Phases 5–8).

> This roadmap was reconstructed from the live codebase map (`.planning/codebase/`, 2026-06-19) after the original docs were found to describe a superseded template-centric product.

## Milestones

- ✅ **v1.0 Foundation** — Phases 0–3 (DONE)
- 🚧 **v1.0 Monetization** — Phase 4 (in progress)
- 📋 **v2.0 Authoring & Delivery** — Phases 5–8 (planned, from flow/flow.md)

## Phases

- [x] **Phase 0: Infrastructure** - Monorepo, docker-compose, Prisma, BullMQ (DONE)
- [x] **Phase 1: Auth & Users** - Google OAuth + JWT (DONE)
- [x] **Phase 2: Characters & Story Types** - Character CRUD + portraits, story type catalog (DONE)
- [x] **Phase 3: Story Creation & Streaming AI Generation** - free-form /create + SSE streaming text & async illustrations (DONE)
- [ ] **Phase 3.1: Landing & Auth UI** - bring design/ landing into the frontend (static), wire sign-in to existing Google auth, restyle the personal cabinet to the new design (INSERTED)
- [ ] **Phase 4: Subscriptions & Payments** - Stripe subscriptions gating AI generation
- [ ] **Phase 5: Authoring Polish** - @-mention characters, "Make it super" prompt enhancement (v2.0)
- [ ] **Phase 6: Reactions & Sharing** - like/dislike/share/bookmark/print/report (v2.0)
- [ ] **Phase 7: AI Story Editor & Character Discovery** - revise finished stories, save discovered characters (v2.0)
- [ ] **Phase 8: PDF Export & Download** - render READY books to downloadable PDFs (v2.0)

## Phase Details

<details>
<summary>✅ v1.0 Foundation (Phases 0–3) — DONE</summary>

### Phase 0: Infrastructure
**Goal**: Working monorepo and local service stack.
**Status**: DONE
**Requirements**: REQ-INFRA, REQ-STACK
**Success Criteria** (validated):
  1. Monorepo with backend/ (Nest.js) and frontend/ (Next.js) builds.
  2. docker-compose brings up PostgreSQL, Redis, and MinIO.
  3. Prisma connects to PostgreSQL and BullMQ connects to Redis.
**Plans**: Complete

### Phase 1: Auth & Users
**Goal**: Parents can sign in with Google.
**Status**: DONE
**Requirements**: REQ-AUTH
**Success Criteria** (validated):
  1. A user signs in with Google and stays authenticated via JWT access + refresh tokens.
  2. The refresh endpoint reissues token pairs; logout clears the stored refresh token.

### Phase 2: Characters & Story Types
**Goal**: Users manage reusable characters; story types are available for generation.
**Status**: DONE
**Requirements**: REQ-CHARACTERS, REQ-STORYTYPES, REQ-STORAGE
**Success Criteria** (validated):
  1. A user can create and list characters at `/characters`, with portraits stored in S3.
  2. Story types are seeded and returned by `GET /story-types`.
  3. Files (portraits, illustrations) upload to and serve from S3/MinIO via signed URLs.
**UI hint**: yes

### Phase 3: Story Creation & Streaming AI Generation
**Goal**: Users create stories from a free-form idea and watch them generate live.
**Status**: DONE
**Requirements**: REQ-STORY-CREATE, REQ-STREAM-GEN
**Success Criteria** (validated):
  1. At `/create`, a user writes a free-form prompt, picks a character + story type, sets params, and creates a Book (DRAFT).
  2. `GET /books/:id/stream` streams paragraphs (OpenRouter gpt-4o-mini); illustrations (Gemini via OpenRouter) generate async and arrive over Redis PubSub.
  3. Book status moves DRAFT → GENERATING → READY/FAILED, rendered live in `/stories`.
**UI hint**: yes

</details>

### Phase 3.1: Landing & Auth UI
**Goal**: The new design's landing is live in the frontend, sign-in works from it, and the personal cabinet matches the landing design.
**Depends on**: Phase 3
**Requirements**: REQ-AUTH (UI), REQ-LANDING (new — to be added to REQUIREMENTS.md at plan time)
**Success Criteria** (what must be TRUE):
  1. The landing from `design/landing.html` renders as a static page in the Next.js frontend (no dynamic data, no API calls).
  2. The landing's sign-in entry point drives the existing Google OAuth flow and lands an authenticated user in the app.
  3. The personal cabinet (dashboard) is restyled to match `design/dashboard.html` / `design/styles.css`.
**Source design files**: design/landing.html, design/dashboard.html, design/styles.css
**Plans**: TBD
**UI hint**: yes

### 🚧 v1.0 Monetization (In Progress)

**Milestone Goal:** Monetize the product via Stripe subscriptions that gate AI generation.

### Phase 4: Subscriptions & Payments
**Goal**: A parent can subscribe via Stripe, and AI story generation is gated by an active subscription.
**Depends on**: Phase 3
**Requirements**: REQ-SUBSCRIPTION, REQ-PAYMENTS, REQ-ACCESS-GATING
**Success Criteria** (what must be TRUE):
  1. A user can select a plan and complete a Stripe test-mode checkout.
  2. A Stripe webhook activates/updates the user's subscription (plan, status, dates) in the database.
  3. A user without an active subscription is blocked from creating (`POST /books`) and stream-generating (`GET /books/:id/stream`) stories.
  4. After subscribing, the same user gains access to generation.
**Plans**: TBD
**UI hint**: yes

### 📋 v2.0 Authoring & Delivery (Planned)

**Milestone Goal:** Add the remaining `flow/flow.md` authoring polish, engagement, and PDF delivery on top of the streaming core. Criteria below are directional; refined when each phase is planned.

### Phase 5: Authoring Polish
**Goal**: Richer story authoring at `/create`.
**Depends on**: Phase 4
**Requirements**: REQ-MENTIONS, REQ-PROMPT-ENHANCE
**Success Criteria** (what must be TRUE):
  1. A user can @-mention saved characters inline in the free-form prompt.
  2. "Make it super" rewrites/expands the idea before generation.
**Plans**: TBD
**UI hint**: yes

### Phase 6: Reactions & Sharing
**Goal**: Users react to and share finished stories.
**Depends on**: Phase 5
**Requirements**: REQ-REACTIONS
**Success Criteria** (what must be TRUE):
  1. A user can react to a finished story (like, dislike, share, bookmark, print, report).
**Plans**: TBD
**UI hint**: yes

### Phase 7: AI Story Editor & Character Discovery
**Goal**: Users revise finished stories and grow their character library from generated text.
**Depends on**: Phase 6
**Requirements**: REQ-STORY-EDITOR, REQ-STORY-DISCOVERY
**Success Criteria** (what must be TRUE):
  1. A user can revise a finished story with an AI story editor.
  2. New characters discovered in the text can be saved to the user's character library.
**Plans**: TBD
**UI hint**: yes

### Phase 8: PDF Export & Download
**Goal**: A parent can export a finished story to a downloadable PDF.
**Depends on**: Phase 4
**Requirements**: REQ-PDF
**Success Criteria** (what must be TRUE):
  1. A user can export a READY book to a PDF; `Book.pdfUrl` is persisted.
  2. A user can preview and download the PDF from the frontend.
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:** 0 → 1 → 2 → 3 → 3.1 → 4 → 5 → 6 → 7 → 8

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 0. Infrastructure | v1.0 | -/- | Complete | (brownfield) |
| 1. Auth & Users | v1.0 | -/- | Complete | (brownfield) |
| 2. Characters & Story Types | v1.0 | -/- | Complete | (brownfield) |
| 3. Story Creation & Streaming Generation | v1.0 | -/- | Complete | (brownfield) |
| 3.1 Landing & Auth UI | v1.0 | 0/TBD | Not started | - |
| 4. Subscriptions & Payments | v1.0 | 0/TBD | Not started | - |
| 5. Authoring Polish | v2.0 | 0/TBD | Not started | - |
| 6. Reactions & Sharing | v2.0 | 0/TBD | Not started | - |
| 7. AI Story Editor & Character Discovery | v2.0 | 0/TBD | Not started | - |
| 8. PDF Export & Download | v2.0 | 0/TBD | Not started | - |
