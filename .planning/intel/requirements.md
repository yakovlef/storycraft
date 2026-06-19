# Requirements (PRD)

Extracted from PRD-typed documents. One PRD in the ingest set: `DRAFT.md`.
DRAFT.md is a high-level founder brief; requirements below are derived from its
prose. Acceptance criteria are coarse (the brief predates the SPECs); where a SPEC
later refined the same scope, that is noted but the requirement intent is preserved
here verbatim from the PRD.

---

## REQ-childrens-book-saas
- source: /Users/novator/Desktop/storycraft/DRAFT.md
- scope: product premise
- description: A SaaS service that generates customized children's books delivered
  as PDFs. Target audience is parents who want personalized, useful, and engaging
  stories for their children.
- acceptance: Parents can produce a customized children's book and obtain it as a PDF.

## REQ-google-auth
- source: /Users/novator/Desktop/storycraft/DRAFT.md
- scope: authentication
- description: Authentication must be via Google.
- acceptance: Users sign in with Google.
- note: Refined by SPEC docs/phase-1-auth.md (Google OAuth via Passport + JWT).

## REQ-domain-entities
- source: /Users/novator/Desktop/storycraft/DRAFT.md
- scope: data model
- description: Core business entities related through the ORM: users, templates,
  books, children (one parent may have many children), illustrations, book pages,
  subscriptions, ratings, an optional referral program, and a jobs table for
  tracking generation queues.
- acceptance: The data model represents these entities and their relations.
- note: SPECs implement a SUBSET (User, Child, Template, TemplatePage, Book,
  BookPage). Illustrations, subscriptions, ratings, referral program, and an
  explicit jobs table are NOT yet specced — see INGEST-CONFLICTS.md (auto-resolved /
  deferred per ROADMAP.md phases 4, 5, and post-MVP).

## REQ-subscriptions
- source: /Users/novator/Desktop/storycraft/DRAFT.md
- scope: monetization
- description: Users pay via subscription.
- acceptance: A user can purchase a subscription that gates access.
- note: Deferred to ROADMAP Phase 5 (Stripe); not yet specced.

## REQ-ratings
- source: /Users/novator/Desktop/storycraft/DRAFT.md
- scope: engagement (optional)
- description: Ratings for books/templates.
- acceptance: Users can rate content.
- note: Deferred to ROADMAP post-MVP; not yet specced.

## REQ-referral-program
- source: /Users/novator/Desktop/storycraft/DRAFT.md
- scope: growth (optional)
- description: Possible referral program.
- acceptance: TBD — marked optional in source.
- note: Deferred to ROADMAP post-MVP; not yet specced.

## REQ-stack
- source: /Users/novator/Desktop/storycraft/DRAFT.md
- scope: technology
- description: Nest.js backend, Next.js frontend, Prisma ORM, Redis (possibly) for
  BullMQ queues, PostgreSQL database, local environment in Docker, S3-compatible
  storage on MinIO for testing and any S3-compatible store in production.
- acceptance: The system is built on this stack.
- note: Fully corroborated and refined by SPEC docs/phase-0-infrastructure.md.

count: 7 requirements (1 source PRD)
