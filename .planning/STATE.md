---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: Monetization
current_phase: 4
current_phase_name: subscriptions-payments
status: executing
stopped_at: Plans 04-01..04-03 complete; 04-02 Task 1 (Stripe Dashboard setup) outstanding
last_updated: "2026-09-18"
last_activity: 2026-09-18
last_activity_desc: Phase 4 plans 01-03 executed
progress:
  total_phases: 1
  completed_phases: 0
  total_plans: 7
  completed_plans: 3
  percent: 43
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-06-19)

**Core value:** A parent can turn a free-form idea plus reusable characters into a personalized, illustrated children's story that generates live, page by page.
**Current focus:** Phase 4 — subscriptions-payments

## Current Position

Phase: 4 (subscriptions-payments) — EXECUTING
Plan: 3 of 7
Status: Backend billing core done (data model, Stripe tracer, generation gate). Blocked on Stripe Dashboard setup for the live smoke test.
Last activity: 2026-09-18 — Phase 4 plans 01-03 executed

Phase 3.1: complete, VERIFICATION.md filed 2026-07-17.

Progress: [████------] 43% (3 of 7 plans)

## Performance Metrics

**Velocity:**

- Total plans completed: 0 (Phases 0–3 are brownfield, no GSD plans tracked)
- Average duration: -

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 0–3 (brownfield) | - | - | - |

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 03.1 P01 | 12min | 2 tasks | 0 files |
| Phase 03.1 P02 | 5min | 3 tasks | 3 files |
| Phase 03.1 P03 | 15min | 2 tasks | 2 files |
| Phase 03.1 P04 | 20min | 2 tasks | 3 files |
| Phase 03.1 P05 | 25min | 4 tasks | 4 files |
| Phase 03.1 P08 | 20min | 2 tasks | 2 files |
| Phase 03.1 P06 | 8min | 1 tasks | 1 files |
| Phase 03.1 P07 | 30min | 2 tasks | 2 files |
| Phase 03.1 P09 | 26min | 3 tasks | 4 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table. Recent decisions affecting current work:

- Product is character-centric + streaming (no Template/Child model). Free-form `Book.prompt` + Character + StoryType.
- AI via OpenRouter: `openai/gpt-4o-mini` (text), `google/gemini-2.5-flash-image` (images). Not direct OpenAI/DALL-E.
- Generation is SSE streaming (`GET /books/:id/stream`) with async illustrations (BullMQ + Redis PubSub).
- Stripe (test mode) chosen for v1 payments; Paddle out of scope.
- Authoritative codebase map lives in `.planning/codebase/`.
- [Phase ?]: identity-source: option-b - widen AuthController.getMe to return {id,email,name,avatar,role} from the User row; email-local-part fallback still required (name/avatar nullable); no downstream plan (05/06/09) yet implements the backend change - flagged gap
- [Phase ?]: legal-copy: option-b - /terms and /privacy ship an honest not-yet-published stub with no contact link (no contact channel exists in the product); STATE.md todo for real legal copy stays open
- [Phase ?]: storycraft.css copied byte-for-byte from design/styles.css (cp, not retype), verified via diff -q gate
- [Phase ?]: globals.css strips zinc :root vars, @theme inline, prefers-color-scheme dark, and body override per D-07; adds prefers-reduced-motion block for .star/.floaty/.badge--gen .dot
- [Phase ?]: layout.tsx binds Fredoka to --font-display and Nunito to --font-body via next/font/google; metadata translated to English per D-08
- [Phase ?]: [Phase 3.1-03]: landing.css .foot-grid uses repeat(2, 1fr) — Company footer column (About/Blog/Careers/Press) removed entirely per Link Contract, leaving brand + Product + Support
- [Phase ?]: [Phase 3.1-03]: landing nav label for #gallery renamed 'Templates' -> 'Gallery' — avoids resurrecting the superseded template-centric product's vocabulary (D-01)
- [Phase ?]: [Phase 3.1-03]: / is now public static landing; only the getTokens() -> /characters redirect branch remains, anonymous visitors always see the landing
- [Phase ?]: [Phase 3.1-04]: /login brand-mark SVG sized via explicit width/height attrs (40x40), not a page-scoped CSS file, since the plan forbids adding one for this route
- [Phase ?]: [Phase 3.1-04]: /terms and /privacy render legal-copy option-b stub verbatim, no contact link, no clause headings
- [Phase ?]: [Phase 3.1-05]: AuthController.getMe delegates to AuthService.getMe(userId) with explicit Prisma select (id/email/name/avatar/role) — refreshToken/googleId never leave the DB
- [Phase ?]: [Phase 3.1-05]: (app) route group shell gates chrome+children render on the /auth/me fetch resolving (not just localStorage token presence) — avoids react-hooks/set-state-in-effect and validates the bearer token server-side before painting
- [Phase ?]: [Phase 3.1-06]: /settings avatar rendering mirrors the shell exactly (initials only, no avatar-URL <img>) to avoid a second, divergent avatar algorithm
- [Phase ?]: [Phase 3.1-06]: /settings Name row omitted (not blanked) when GET /auth/me returns null name, per D-06; Email always rendered, id/role never rendered
- [Phase ?]: [Phase 3.1-07]: /characters/new restyled as a 4-step wizard (Basics/Appearance/Personality/Review) over the real Character fields; no child-profile field from design/builder.html ported
- [Phase ?]: [Phase 3.1-07]: builder.css gets a .style-choices class (not in Task 1's original port list) to avoid JS camelCase gridTemplateColumns colliding with the child-profile grep gate's 'template' substring match
- [Phase ?]: 03.1-09: No progress bar or PDF button anywhere on /stories or /create — GET /books has no page count and Book.pdfUrl is always null until Phase 8 (D-06)
- [Phase ?]: 03.1-09: /stories greeting fetches GET /auth/me (Promise.all with GET /books) to source firstName, name-then-email-local-part fallback, resolving plan 01's flagged identity-source gap

### Pending Todos

- **Phase 4 BLOCKING (owner):** Stripe test Dashboard setup — Product + $5.00/mo USD Price, Customer Portal configuration, and `stripe listen`. Then add `STRIPE_PRICE_ID` and `STRIPE_WEBHOOK_SECRET` to `backend/.env` (`STRIPE_SECRET_KEY` is already there). Until this is done no live checkout smoke test can run; all automated coverage passes without it.
- Phase 3.1: `/terms` and `/privacy` are decided as real static pages, but the **copy is not decided** — product owner to supply text, or the pages ship with placeholder copy. Resolve at discuss/plan time.

### Blockers/Concerns

- **The landing (`frontend/src/app/page.tsx`) advertises the superseded child-centric product.** Accepted as debt by the product owner 2026-07-17 — recorded, not fixed. Each claim was verified false against the code:
  - "Choose hair, skin tone, eyes and a name" — no such picker exists; the builder collects `name, personality, catchphrase, style, appearance`.
  - "Up to 4 characters per book — siblings welcome" — `Book.characterId` is a single nullable FK. One character per book.
  - "10,000+ families" — fabricated metric. (D-09 deleted the equivalent "80,000 families" from `/welcome`; this one survived because the UI-SPEC Copywriting Contract locked it. The planner flagged the inconsistency at plan time.)
  - FAQ "you build your child's character from simple choices like hair, eyes and skin tone" — the builder has no photo upload at all.
  - FAQ "it's encrypted, used only to create your book… We never sell or share your family's data" — an **unverified security and privacy claim**. Same class as the legal prose we refused to generate for `/terms` (`legal-copy: option-b`), but it shipped.
  - **Why it got through:** D-01 forbade porting *entities, fields, and IA* from the mockups. Marketing copy is none of those, so executors treated it as part of the "visual language". D-01's wording needs widening to cover product claims before the next design port.

- Original root docs (`docs/phase-*.md`, root `ROADMAP.md`, May 2026) describe a superseded template-centric product — do NOT use them for planning. `.planning/` (rebuilt 2026-06-19) is authoritative.
- v2.0 (Phases 5–8) features are not yet built; acceptance criteria are directional until each phase is planned.
- Phase 3.1: identity-source option-b (widen GET /auth/me) was authorized but no plan (05, 06, or 09) currently modifies backend/src/auth/auth.controller.ts to implement it - those plans as written still assume { id, email, role } only. Must add the backend task to one of them, or accept option-a-equivalent behavior, before those plans execute.

### Roadmap Evolution

- Phase 3.1 inserted after Phase 3: Landing & Auth UI: design/ landing as static page, wire sign-in to existing Google auth, restyle dashboard to new design (URGENT)
- Phase 3.1 scope widened 2026-07-17 (no new milestone — the existing phase already owned this goal): + shared nav shell, + builder.html, + design pass on create/stories, + link contract. `/login` kept and restyled, reversing the 2026-06-25 decision to delete it.

## Deferred Items

| Category | Item | Status | Deferred At |
|----------|------|--------|-------------|
| Delivery | PDF export (REQ-PDF) | Future — Phase 8 | 2026-06-19 |
| Authoring | @-mentions, "Make it super" (REQ-MENTIONS, REQ-PROMPT-ENHANCE) | Future — Phase 5 | 2026-06-19 |
| Engagement | Reactions (REQ-REACTIONS) | Future — Phase 6 | 2026-06-19 |
| Authoring | AI editor, character discovery (REQ-STORY-EDITOR, REQ-STORY-DISCOVERY) | Future — Phase 7 | 2026-06-19 |
| Engagement | Ratings (REQ-RATINGS) | Out of scope | 2026-06-19 |
| Growth | Referral program (REQ-REFERRAL) | Out of scope | 2026-06-19 |
| Payments | Paddle provider (REQ-PADDLE) | Out of scope | 2026-06-19 |

## Session Continuity

Last session: 2026-08-13T11:42:52.433Z
Stopped at: Phase 4 UI-SPEC approved
Resume file: .planning/phases/04-subscriptions-payments/04-UI-SPEC.md
