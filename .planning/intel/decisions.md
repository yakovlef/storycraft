# Decisions (ADRs)

No ADR-typed documents were present in the ingest set. No locked or proposed
architectural decisions were extracted.

Architectural choices that appear in the source material live as SPEC-level
constraints (see `constraints.md`) rather than formal decision records. If any of
the following should become binding decisions, promote them to an ADR before the
next ingest:

- PostgreSQL as primary datastore (source: docs/phase-0-infrastructure.md, DRAFT.md)
- Redis + BullMQ for the generation job queue (source: docs/phase-0-infrastructure.md, docs/phase-3-ai-generation.md)
- S3/MinIO for file storage (source: docs/phase-0-infrastructure.md, docs/phase-2-templates-books.md)
- Google OAuth + JWT (access/refresh) for auth (source: docs/phase-1-auth.md)
- OpenAI gpt-4o-mini (text) + DALL-E 3 (images) for generation (source: docs/phase-3-ai-generation.md)

count: 0 ADRs, 0 locked
