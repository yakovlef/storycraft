# Codebase Concerns

**Analysis Date:** 2026-06-19

## Tech Debt

### Refresh Token Vulnerability (Auth)
- Issue: Refresh tokens are stored in plain text in database and passed through URL query parameters during OAuth callback, exposing them to browser history and logs
- Files: `backend/src/auth/auth.service.ts`, `backend/src/auth/auth.controller.ts`, `frontend/src/lib/auth.ts`
- Impact: Compromised refresh tokens allow indefinite session hijacking; URL-based token passing violates OAuth security best practices
- Fix approach: Use HTTP-only secure cookies for token storage instead of localStorage; implement proper token refresh endpoint with POST body instead of URL parameters; hash refresh tokens in database

### No Request/Response Validation (All Controllers)
- Issue: DTOs defined only as TypeScript interfaces without runtime validation; no class-validator decorators
- Files: `backend/src/books/books.service.ts`, `backend/src/characters/characters.service.ts`, `backend/src/auth/auth.controller.ts`
- Impact: Malformed requests can cause crashes or expose unintended data; no protection against invalid input types (e.g., negative lengthParagraphs)
- Fix approach: Implement proper NestJS DTOs with class-validator decorators; add @Body() validation pipes in all controllers

### Insufficient Role-Based Access Control
- Issue: RolesGuard exists but is never used on any controller endpoint; role field exists in User model but never enforced
- Files: `backend/src/auth/guards/roles.guard.ts`, `backend/src/auth/auth.service.ts`
- Impact: For upcoming payments/subscriptions phase, no way to enforce premium features, subscription tiers, or feature flags; admin routes unprotected
- Fix approach: Apply @Roles() decorator to premium endpoints; implement subscription status check in RolesGuard logic

### No Subscription/Subscription Status in Schema
- Issue: Prisma schema lacks subscription-related fields for upcoming payment integration
- Files: `backend/prisma/schema.prisma`
- Impact: Blocking work on access gating and payments; will require migration that locks database during schema update
- Fix approach: Add subscriptionStatus, subscriptionTier, subscriptionExpiresAt, and stripeCustomerId to User model before phase 4

### Hardcoded Defaults and Missing Production Config
- Issue: S3_ENDPOINT defaults to `http://localhost:9000` (MinIO development), REDIS_HOST defaults to localhost
- Files: `backend/src/s3/s3.service.ts`, `backend/src/app.module.ts`, `backend/src/generation/redis-pubsub.service.ts`
- Impact: Production deployments will fail silently if env vars not set; local development accidentally uses production endpoints if MINIO_ENDPOINT not explicitly set
- Fix approach: Use getOrThrow() instead of get() with defaults; document all required env vars in .env.example; add env validation on app startup

## Known Bugs

### Book Status State Machine Not Enforced
- Symptoms: Book can be streamed/generated multiple times if status check is bypassed; concurrent generation requests create race conditions
- Files: `backend/src/generation/generation.service.ts` (lines 33-35)
- Trigger: Rapidly calling `/books/:id/stream` endpoint twice
- Workaround: Frontend must debounce stream requests; backend has no database-level prevention

### Unhandled Error in Streaming Pipeline
- Symptoms: If AI model fails to describe scene (line 44-48 catch block), generation continues with unvalidated raw paragraph text without logging severity
- Files: `backend/src/generation/illustration.processor.ts` (line 46)
- Trigger: When OpenRouter description endpoint times out or returns error
- Workaround: Silent catch allows generation to proceed, but illustration prompt may be poor quality

### Character Portrait Generation Unretried
- Symptoms: Character creation fails if portrait generation fails (e.g., OpenRouter rate limit); entire character creation transaction fails without rollback
- Files: `backend/src/characters/characters.service.ts` (line 54)
- Trigger: Create character endpoint called during OpenRouter rate limit window
- Workaround: User must manually retry entire character creation; portrait S3 upload is not atomic with database write

### Redis Connection Leak on Unsubscribe
- Symptoms: Each book stream creates a new Redis subscriber connection that may not properly disconnect if client drops abruptly
- Files: `backend/src/generation/redis-pubsub.service.ts` (line 32-46)
- Trigger: Client closes connection during active stream generation
- Workaround: Redis connections eventually timeout, but temporary accumulation of zombie connections during high traffic

## Security Considerations

### JWT Secret Key Reuse Across Token Types
- Risk: Same JWT_SECRET used for both access and refresh tokens; if one is leaked, both are compromised
- Files: `backend/src/auth/auth.service.ts` (lines 38-44)
- Current mitigation: Different expiry times (15m vs 7d)
- Recommendations: Use separate JWT_SECRET and JWT_REFRESH_SECRET with different purposes; validate token type in JWT strategy to prevent refresh token reuse as access token

### Google OAuth Callback Injection Risk
- Risk: GOOGLE_CALLBACK_URL pulled from env and used in redirect without validation; vulnerable to open redirect if env misconfigured
- Files: `backend/src/auth/auth.controller.ts` (line 33), `backend/src/auth/strategies/google.strategy.ts` (line 12)
- Current mitigation: Callback URL must be pre-registered in Google Console
- Recommendations: Validate callback URL is whitelist of expected domains; use constant instead of env var if possible

### No API Rate Limiting
- Risk: AI generation endpoints (character portrait, book streaming) have no rate limits; malicious actor can spam requests to exhaust OpenRouter quota and S3 storage
- Files: `backend/src/characters/characters.service.ts`, `backend/src/generation/generation.service.ts`, `backend/src/generation/illustration.processor.ts`
- Current mitigation: None
- Recommendations: Add @nestjs/throttler guards; implement per-user quota tracking in database; log all generation requests

### S3 Signed URLs Expire but Cached in Frontend
- Risk: Frontend may cache S3 signed URLs in component state; if user's session is revoked, cached URLs remain valid until expiration (default 3600s)
- Files: `backend/src/s3/s3.service.ts` (line 51), `backend/src/books/books.service.ts` (line 63)
- Current mitigation: Default 1-hour expiration
- Recommendations: Reduce signed URL TTL to 15-30 minutes; implement URL refresh on access denied; store URLs client-side only during active session

### Insufficient Google Profile Validation
- Risk: Assumes profile.emails[0] exists without null checks; can crash if Google returns profile without email (though unlikely in practice)
- Files: `backend/src/auth/strategies/google.strategy.ts` (line 25)
- Current mitigation: None
- Recommendations: Add null checks; reject profiles without verified email

### Environment Variable Secrets in Error Messages
- Risk: AiService error handling may leak API key if OpenRouter returns detailed error response
- Files: `backend/src/ai/ai.service.ts` (lines 110-122)
- Current mitigation: Key is in env var, not hardcoded
- Recommendations: Sanitize error messages; log full error server-side only, return generic message to client

## Performance Bottlenecks

### N+1 Query Problem in Book Retrieval
- Problem: BooksService.findOne() loads book, then calls Promise.all() to fetch signed URLs for every page's every illustration
- Files: `backend/src/books/books.service.ts` (lines 55-68)
- Cause: Individual S3 getSignedUrl calls for each illustration after database query
- Improvement path: Batch S3 signed URL generation; consider caching URLs in response for short TTL; use database view for pagination to avoid loading all pages

### Illustration Generation Queued but No Progress Reporting
- Problem: User streaming book sees `illustration_start` event but no indication of queue position or retry status if illustration fails
- Files: `backend/src/generation/generation.service.ts` (line 81), `backend/src/generation/illustration.processor.ts` (line 83)
- Cause: BullMQ queue used but no queue metrics exposed to client
- Improvement path: Publish queue stats (position, estimated wait) to SSE stream; expose `/books/:id/generation-status` endpoint

### AI Model Latency Unoptimized
- Problem: For each page, calls ai.describeScene() synchronously before ai.generateImage(); if describe fails (swallowed), both calls still happen sequentially
- Files: `backend/src/generation/illustration.processor.ts` (lines 42-48, 57-60)
- Cause: No parallelization; error handling doesn't short-circuit
- Improvement path: Parallelize description and image generation if independent; implement timeout-based fallback for description

## Fragile Areas

### Character Update Without Validation
- Files: `backend/src/characters/characters.service.ts` (lines 63-74)
- Why fragile: UpdateCharacterDto allows partial updates; if user sends empty object, character silently succeeds with no changes (confusing UX); no validation that required fields remain populated
- Safe modification: Check that updatable fields are present and non-empty; return diff of changes made
- Test coverage: No tests for update endpoint; missing tests for null/empty field handling

### Book Stream Concurrency
- Files: `backend/src/generation/generation.service.ts` (lines 22-127)
- Why fragile: Book status check is not atomic with update to GENERATING; between check and update, another request can stream same book; if AI streaming fails partway, partial pages remain
- Safe modification: Use database transaction with SELECT FOR UPDATE; implement idempotent resume-generation logic
- Test coverage: No concurrent request tests; no test for partial generation recovery

### Illustration Processor Error Handling
- Files: `backend/src/generation/illustration.processor.ts` (lines 83-89)
- Why fragile: Publishes illustration_failed event but book status remains GENERATING; no mechanism to set book to FAILED if all illustrations fail; if Redis publish fails, error is lost
- Safe modification: Track failed page count; if threshold exceeded, set book to FAILED; add circuit breaker for OpenRouter
- Test coverage: No tests for this processor; no integration tests for error paths

### Frontend Token Refresh Loop
- Files: `frontend/src/lib/auth.ts` (lines 21-31)
- Why fragile: fetchWithAuth() has no retry logic for 401 responses; if token expires, fetch fails immediately; no background refresh mechanism
- Safe modification: Implement automatic token refresh on 401; queue requests while refreshing; handle refresh failure gracefully
- Test coverage: No tests for auth flow; no tests for expired token handling

### Redis PubSub Subscriber Unsubscribe Race
- Files: `backend/src/generation/redis-pubsub.service.ts` (lines 44-46)
- Why fragile: If client closes AND unsubscribe happens simultaneously, disconnect() may throw; unsubscribe function called in finally block but no error handling
- Safe modification: Wrap disconnect in try-catch; implement subscription timeout; use weak references to track subscriptions
- Test coverage: No tests for subscription lifecycle; no chaos tests for connection drops

## Scaling Limits

### Redis Single Instance
- Current capacity: Single Redis instance for PubSub and BullMQ; no clustering or sentinel
- Limit: Breaks when you have >1000 concurrent active streams; any Redis downtime drops all in-flight generations
- Scaling path: Migrate to Redis Cluster or ElastiCache; implement message persistence in database as fallback; use dedicated PubSub instance separate from queue

### OpenRouter API Quota Untracked
- Current capacity: No per-user or per-account quota tracking
- Limit: Malicious user can exhaust entire OpenRouter monthly budget in hours; no per-request cost estimation
- Scaling path: Track token usage per user and per API call; implement per-user rate limits; pre-charge or credit system for paid tiers

### Database Connections Not Pooled for BullMQ
- Current capacity: Each illustration processor may create separate DB connection; Prisma connection pool default 5-10 connections
- Limit: 100+ concurrent illustrations exhaust pool, pending jobs hang
- Scaling path: Configure Prisma connection pool to match BullMQ worker count; use dedicated read-only connection for non-transactional queries

### S3 Storage Unbounded
- Current capacity: Every character portrait + every book illustration stored indefinitely
- Limit: S3 costs scale linearly; 1000 characters × ~100 portraits = 100k images at ~100KB each = 10GB minimum
- Scaling path: Implement image expiry policy; cache/deduplicate character portraits; use CloudFront CDN; implement archive process for old books

## Dependencies at Risk

### passport-google-oauth20 v2.0.0 (May 2021)
- Risk: Abandoned; last update >3 years old; no OAuth 2.1 compliance; potential security issues in legacy dependencies
- Impact: Google may deprecate v2 of OAuth (already happening); PKCE not supported
- Migration plan: Migrate to @oauth-everything/google or native OAuth library; implement PKCE in auth flow

### puppeteer v25.x (Unused Dev Dependency)
- Risk: Included in package.json but never imported; may cause vulnerabilities in transitive dependencies
- Impact: Maintenance burden; increases bundle if accidentally deployed
- Migration plan: Remove from package.json; if PDF generation needed, use pdf-lib only (already present)

### OpenAI SDK v6.37.0 (Custom OpenRouter Integration)
- Risk: Using openai SDK patched to work with OpenRouter; OpenAI may break compatibility in major versions
- Impact: Breaking changes in OpenAI SDK won't be tested against OpenRouter
- Migration plan: Create wrapper to abstract API provider; unit test both OpenAI and OpenRouter endpoints; consider openrouter-js library instead

## Missing Critical Features

### Idempotency Keys
- Problem: Book generation has no idempotency key; retrying failed generation request creates duplicate pages and illustrations
- Blocks: Reliable client retry logic; webhook-based photo processing

### Subscription Status Checking
- Problem: No way to enforce premium features (more characters, longer books, better models); all users have unlimited access
- Blocks: Monetization; paid tier work; feature gating

### Audit Logging
- Problem: No logging of who created/modified what, when, and from where; no sensitive operation audit trail
- Blocks: Fraud investigation; GDPR compliance; understanding which user caused which cost

### Duplicate Detection
- Problem: Users can create identical characters or books with no deduplication
- Blocks: User experience improvements; recommendation system; storage optimization

## Test Coverage Gaps

### Auth Flow
- What's not tested: Google OAuth callback, JWT validation, token refresh, logout, multiple browser sessions
- Files: `backend/src/auth/auth.service.ts`, `backend/src/auth/auth.controller.ts`
- Risk: Breaking auth changes undetected; offline testing impossible; OAuth state parameter not validated
- Priority: High (blocks all user access)

### Book Generation Pipeline
- What's not tested: SSE streaming, paragraph buffering, illustration queueing, error recovery, partial generation state
- Files: `backend/src/generation/generation.service.ts`, `backend/src/generation/illustration.processor.ts`
- Risk: Streaming breaks in production; race conditions during concurrent generation; zombie processes if streaming fails
- Priority: High (core feature)

### Concurrency and Race Conditions
- What's not tested: Simultaneous requests to same resource (book stream, character update), database transaction isolation
- Files: All controller endpoints
- Risk: Data corruption; silent failures; hard-to-reproduce production bugs
- Priority: High (payment safety)

### Error Paths
- What's not tested: OpenRouter failures, S3 failures, Redis failures, database failures, malformed input, missing required fields
- Files: All service classes
- Risk: Unhandled exceptions crash endpoints; error messages leak sensitive data; no graceful degradation
- Priority: Medium (reliability)

### Frontend Auth Persistence
- What's not tested: Token refresh on startup, expired token handling, logout flow, navigation guards, localStorage corruption
- Files: `frontend/src/lib/auth.ts`, `frontend/src/app/auth/callback/page.tsx`
- Risk: Users log out unexpectedly; broken auth state persists; xss via localStorage token theft
- Priority: Medium (user experience)

---

*Concerns audit: 2026-06-19*
