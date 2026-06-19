## Conflict Detection Report

Mode: new (net-new bootstrap)
Precedence: ADR > SPEC > PRD > DOC
Docs ingested: 7 (1 PRD, 5 SPEC, 1 DOC, 0 ADR)
Cycle detection: run on cross-ref graph — no cycles (cross_refs point only to
non-classified filenames).

### BLOCKERS (0)

None.

- No ADRs present, so no LOCKED-vs-LOCKED contradiction is possible.
- No UNKNOWN / low-confidence classifications (all 7 are high-confidence,
  manifest-override).
- No cross-ref cycles.

### WARNINGS (0)

None requiring user resolution before routing.

- No two PRDs define the same scope with divergent acceptance criteria (only one
  PRD exists: DRAFT.md), so there are no competing acceptance variants to preserve.
- The largest substantive divergence (flow.md UX vs implemented SPECs) is between a
  DOC and SPECs, which precedence resolves automatically — recorded under INFO below.

### INFO (2)

[INFO] Auto-resolved: SPEC > PRD on domain entity coverage
  Found: /Users/novator/Desktop/storycraft/DRAFT.md (PRD) lists business entities
    including illustrations, subscriptions, ratings, a referral program, and a "jobs"
    table.
  Found: docs/phase-1-auth.md, docs/phase-2-templates-books.md,
    docs/phase-3-ai-generation.md (SPEC) implement only User, Child, Template,
    TemplatePage, Book, BookPage. Generation jobs are handled via BullMQ/Redis, not a
    DB jobs table.
  Resolution: This is deferral, not contradiction. SPECs are authoritative for what
    is built today; the remaining PRD entities are scheduled in
    /Users/novator/Desktop/storycraft/ROADMAP.md — subscriptions = Phase 5, ratings
    and referral program = Post-MVP. PDF/pdfUrl is Phase 4. The deferred requirements
    are preserved in intel/requirements.md (REQ-subscriptions, REQ-ratings,
    REQ-referral-program, REQ-domain-entities) with notes.
  → No action required; confirm Phase 4/5/Post-MVP scope when those phases are planned.

[INFO] Auto-resolved: SPEC > DOC on authoring/generation UX (LARGE divergence — review advised)
  Found: /Users/novator/Desktop/storycraft/flow/flow.md (DOC) describes a
    character-centric, story-prompt product: create Characters
    (name/personality/catchphrase/appearance, 4 styles), free-form story idea at
    /create with @-mention of characters and "Make it super", paragraph-by-paragraph
    streaming at /streamingStory, in-story "new character discovery", AI story editor,
    reactions (like/dislike/share/bookmark/print/report), and free-story limits.
  Found: docs/phase-1..3 (SPEC) implement a template-centric product: select a
    Template -> customize (childName, style) -> create Book -> batch BullMQ generation
    with POST /books/:id/generate and 3s polling of GET /books/jobs/:jobId
    (progress bar, not streaming). There is no Character entity, no @-mention prompt,
    no streaming, no discovery/editor/reactions.
  Resolution: DOC is the lowest-precedence source; the SPECs win for build truth and
    are reflected as-is in intel/constraints.md. The flow.md content is retained as
    product-direction context in intel/context.md, each topic annotated with the
    divergence.
  → Auto-resolved by precedence, but the gap is product-direction-sized, not cosmetic.
    Recommend the user confirm whether flow.md represents the intended future product
    (in which case it should be promoted to PRDs/ADRs to drive roadmap) or is stale.
