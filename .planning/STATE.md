---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: Monetization
current_phase: 3.1
current_phase_name: Landing & Auth UI
status: planning
stopped_at: Phase 3.1 planned — 9 plans, 2 decisions pending in plan 01
last_updated: "2026-07-17T11:01:36.016Z"
last_activity: 2026-07-17
last_activity_desc: "Revised Phase 3.1 scope to the full design/ port: landing, restyled /login, dashboard, shared nav shell across all authenticated routes, builder, and a link contract. UI-SPEC updated with a Decision Log."
progress:
  total_phases: 2
  completed_phases: 0
  total_plans: 9
  completed_plans: 0
  percent: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-06-19)

**Core value:** A parent can turn a free-form idea plus reusable characters into a personalized, illustrated children's story that generates live, page by page.
**Current focus:** Phase 3.1 — Landing & Auth UI

## Current Position

Phase: 3.1 (Landing & Auth UI) — inserted before Phase 4 (Stripe)
Plan: 0 of TBD in current phase
Status: Ready to discuss/plan
Last activity: 2026-07-17 — Revised Phase 3.1 scope to the full design/ port: landing, restyled /login, dashboard, shared nav shell across all authenticated routes, builder, and a link contract. UI-SPEC updated with a Decision Log.

Progress: [████░░░░░] 44% (phases complete)

## Performance Metrics

**Velocity:**

- Total plans completed: 0 (Phases 0–3 are brownfield, no GSD plans tracked)
- Average duration: -

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 0–3 (brownfield) | - | - | - |

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table. Recent decisions affecting current work:

- Product is character-centric + streaming (no Template/Child model). Free-form `Book.prompt` + Character + StoryType.
- AI via OpenRouter: `openai/gpt-4o-mini` (text), `google/gemini-2.5-flash-image` (images). Not direct OpenAI/DALL-E.
- Generation is SSE streaming (`GET /books/:id/stream`) with async illustrations (BullMQ + Redis PubSub).
- Stripe (test mode) chosen for v1 payments; Paddle out of scope.
- Authoritative codebase map lives in `.planning/codebase/`.

### Pending Todos

- Phase 3.1: `/terms` and `/privacy` are decided as real static pages, but the **copy is not decided** — product owner to supply text, or the pages ship with placeholder copy. Resolve at discuss/plan time.

### Blockers/Concerns

- Original root docs (`docs/phase-*.md`, root `ROADMAP.md`, May 2026) describe a superseded template-centric product — do NOT use them for planning. `.planning/` (rebuilt 2026-06-19) is authoritative.
- v2.0 (Phases 5–8) features are not yet built; acceptance criteria are directional until each phase is planned.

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

Last session: 2026-07-17T11:01:35.995Z
Stopped at: Phase 3.1 planned — 9 plans, 2 decisions pending in plan 01
Resume file: .planning/phases/03.1-landing-auth-ui/03.1-01-PLAN.md
