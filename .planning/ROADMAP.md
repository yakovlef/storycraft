# Roadmap: StoryCraft

## Overview

StoryCraft turns templates into personalized, illustrated children's books. The foundation (infrastructure, Google auth + child profiles, template/book management, and AI text+image generation) is already built and validated (Phases 0–3). The remaining v1 MVP makes books deliverable and monetized: render books to downloadable PDFs (Phase 4), then add Stripe subscriptions that gate generation and download (Phase 5). A confirmed future milestone (v2.0) pivots toward a character-centric, streaming authoring experience described in `flow/flow.md`.

## Milestones

- ✅ **v1.0 MVP Foundation** — Phases 0–3 (DONE)
- 🚧 **v1.0 MVP Completion** — Phases 4–5 (in progress)
- 📋 **v2.0 Character-Centric Authoring** — Phases 6–9 (planned, from flow/flow.md)

## Phases

- [x] **Phase 0: Infrastructure** - Monorepo, docker-compose, Prisma, BullMQ (DONE)
- [x] **Phase 1: Auth & Users** - Google OAuth, JWT, child profiles (DONE)
- [x] **Phase 2: Templates & Books** - Admin templates, S3 storage, book creation flow (DONE)
- [x] **Phase 3: AI Generation** - gpt-4o-mini text + DALL-E 3 images via BullMQ queue (DONE)
- [ ] **Phase 4: PDF Generation** - Render books to downloadable PDFs with preview
- [ ] **Phase 5: Subscriptions & Payments** - Stripe subscriptions gating generation and download
- [ ] **Phase 6: Character Creation** - Reusable characters with art styles (v2.0)
- [ ] **Phase 7: Free-Form Story Creation** - /create with @-mentions and prompt enhancement (v2.0)
- [ ] **Phase 8: Story Streaming** - Paragraph-by-paragraph streaming at /streamingStory (v2.0)
- [ ] **Phase 9: Discovery, Editing & Reactions** - In-story discovery, AI editor, reactions (v2.0)

## Phase Details

<details>
<summary>✅ v1.0 MVP Foundation (Phases 0–3) — DONE</summary>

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
**Goal**: Parents can sign in and manage child profiles.
**Status**: DONE
**Requirements**: REQ-AUTH, REQ-CHILDREN
**Success Criteria** (validated):
  1. A user signs in with Google and stays authenticated via JWT access + refresh tokens.
  2. /auth/me returns the current user; refresh issues new token pairs.
  3. A user can create, edit, and delete child profiles in the UI.
**Plans**: Complete

### Phase 2: Templates & Books
**Goal**: Admins manage templates; parents create books from them.
**Status**: DONE
**Requirements**: REQ-TEMPLATES, REQ-BOOKS, REQ-STORAGE
**Success Criteria** (validated):
  1. An ADMIN can CRUD templates, pages, and covers behind RolesGuard.
  2. Published templates appear in the public catalog.
  3. A user picks a template, sets child name + style, and a Book with pages is created.
  4. Files (covers) upload to and serve from S3/MinIO.
**Plans**: Complete
**UI hint**: yes

### Phase 3: AI Generation
**Goal**: Books are filled with AI-generated text and illustrations.
**Status**: DONE
**Requirements**: REQ-AIGEN
**Success Criteria** (validated):
  1. A user triggers generation on a Book via POST /books/:id/generate.
  2. Each page receives gpt-4o-mini text and (where prompted) a DALL-E 3 image stored in S3.
  3. Status moves DRAFT → GENERATING → READY/FAILED with a progress bar via job polling.
**Plans**: Complete
**UI hint**: yes

</details>

### 🚧 v1.0 MVP Completion (In Progress)

**Milestone Goal:** Make generated books deliverable as PDFs and monetized via subscriptions.

### Phase 4: PDF Generation
**Goal**: A parent can turn a READY book into a downloadable, previewable PDF.
**Depends on**: Phase 3
**Requirements**: REQ-PDF
**Success Criteria** (what must be TRUE):
  1. A user can trigger PDF generation on a READY book.
  2. The book's pages (text + images) render into a correct multi-page PDF via Puppeteer.
  3. The PDF is saved to S3 and the Book's pdfUrl is persisted.
  4. A user can preview the book and download the PDF from the frontend.
**Plans**: TBD
**UI hint**: yes

### Phase 5: Subscriptions & Payments
**Goal**: A parent can subscribe via Stripe, and generation/download are gated by subscription.
**Depends on**: Phase 4
**Requirements**: REQ-SUBSCRIPTION, REQ-PAYMENTS, REQ-ACCESS-GATING
**Success Criteria** (what must be TRUE):
  1. A user can select a plan and complete a Stripe test-mode checkout.
  2. A Stripe webhook activates/updates the user's subscription (plan, status, dates) in the database.
  3. A user without an active subscription is blocked from AI generation and PDF download.
  4. After subscribing, the same user gains access to generation and download.
**Plans**: TBD
**UI hint**: yes

### 📋 v2.0 Character-Centric Authoring (Planned)

**Milestone Goal:** Pivot from template-driven books to a character-centric, free-form, streaming authoring experience (per `flow/flow.md`). Scope and acceptance refined when this milestone is planned; criteria below are directional.

### Phase 6: Character Creation
**Goal**: Users create and reuse personalized characters across stories.
**Depends on**: Phase 5
**Requirements**: REQ-CHARACTER
**Success Criteria** (what must be TRUE):
  1. A user can create a character with name, personality, catchphrase, appearance, and an art style.
  2. Created characters are saved and listed on a characters page for reuse.
  3. A user can add multiple characters and start story creation from there.
**Plans**: TBD
**UI hint**: yes

### Phase 7: Free-Form Story Creation
**Goal**: Users author stories from a free-form idea instead of a template.
**Depends on**: Phase 6
**Requirements**: REQ-STORY-CREATE
**Success Criteria** (what must be TRUE):
  1. At /create a user enters a free-form story idea and @-mentions saved characters.
  2. "Make it super" enhances the prompt before generation.
  3. A user can set language, story type, reader age, writing style, and length.
  4. Submitting generation routes the user to the streaming story view.
**Plans**: TBD
**UI hint**: yes

### Phase 8: Story Streaming
**Goal**: Stories appear progressively as they are written and illustrated.
**Depends on**: Phase 7
**Requirements**: REQ-STORY-STREAM
**Success Criteria** (what must be TRUE):
  1. At /streamingStory the story text streams paragraph-by-paragraph.
  2. Illustration placeholders show progress and are replaced by finished images.
  3. The experience replaces batch generation + polling for the new authoring flow.
**Plans**: TBD
**UI hint**: yes

### Phase 9: Discovery, Editing & Reactions
**Goal**: Users extend their world, edit stories, and react to finished stories.
**Depends on**: Phase 8
**Requirements**: REQ-STORY-DISCOVERY, REQ-REACTIONS
**Success Criteria** (what must be TRUE):
  1. New characters discovered in the text can be added to the user's world.
  2. A user can revise a finished story with an AI story editor.
  3. A user can react to a story (like, dislike, share, bookmark, print, report).
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:** 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 0. Infrastructure | v1.0 | -/- | Complete | (brownfield) |
| 1. Auth & Users | v1.0 | -/- | Complete | (brownfield) |
| 2. Templates & Books | v1.0 | -/- | Complete | (brownfield) |
| 3. AI Generation | v1.0 | -/- | Complete | (brownfield) |
| 4. PDF Generation | v1.0 | 0/TBD | Not started | - |
| 5. Subscriptions & Payments | v1.0 | 0/TBD | Not started | - |
| 6. Character Creation | v2.0 | 0/TBD | Not started | - |
| 7. Free-Form Story Creation | v2.0 | 0/TBD | Not started | - |
| 8. Story Streaming | v2.0 | 0/TBD | Not started | - |
| 9. Discovery, Editing & Reactions | v2.0 | 0/TBD | Not started | - |
