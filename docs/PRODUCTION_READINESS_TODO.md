# Production Readiness Plan (Lean, Final)

This document is the single source of truth for pre-deploy production hardening.

## Decisions Locked

### Retrieval and indexing (keep as-is)
- Keep hybrid RAG retrieval: pgvector HNSW + PostgreSQL FTS GIN.
- Keep current query flow in retriever (vector + FTS + RRF + rerank).
- Do not add more retrieval indexes unless profiling proves need.

### Analytics (deferred for now)
- Analytics endpoint wiring removed from API router.
- Frontend analytics startup removed from tutoring page.
- Revisit analytics later with a dedicated plan.

### Logging and observability (tool choices)
- Backend logger: Pino + pino-http.
- Error and trace monitoring: Sentry.
- Uptime and incident alerts: Better Stack Uptime.
- Optional RAG quality and tracing (phase 2): Langfuse.

## Why these tools (lean and mostly used)

### Pino (+ pino-http)
- Fast structured JSON logs.
- Minimal config overhead.
- Easy requestId correlation.

### Sentry
- Captures backend exceptions and slow transactions.
- Gives stack traces, release health, and alert routing.

### Better Stack Uptime
- Lightweight uptime checks and alerting.
- Fast setup and low operational burden.

### Langfuse (later)
- Purpose-built LLM/RAG tracing and evaluation.
- Add only after baseline production stability is in place.

## Pre-Deploy Checklist (must complete before launch)

### API correctness and safety
- [x] Standardize all controller errors to AppError + global errorHandler output.
- [x] Remove ad-hoc error json responses in controllers.
- [x] Add requestId middleware at API edge.
- [x] Include requestId in all logs and error responses.
- [x] Add global rate limiting middleware.
- [x] Add global request timeout middleware.
- [x] Keep payload limits in express.json/urlencoded and verify limits by endpoint category.

### Backend observability
- [x] Add logger adapter using pino/pino-http.
- [x] Replace console.warn/error with logger calls.
- [x] Add Sentry SDK for Node with environment/release tags.
- [x] Capture unhandledRejection and uncaughtException through logger + Sentry.

### Frontend resilience
- [x] Add app-level ErrorBoundary around RouterProvider.
- [x] Add unified error notification path for React Query and API failures.
- [x] Ensure ApiError normalization is used in all network paths.

### Operations
- [ ] Configure health checks and uptime monitor endpoint.
- [ ] Define alert routing (email/Slack) for errors and downtime.
- [ ] Define runbook for incident triage (5xx spike, DB timeout, auth failure).

### Security baseline
- [ ] Verify protected routes enforce requireAuth + per-resource authorization.
- [x] Verify request validation at all API boundaries (Zod schemas).
- [x] Verify no secrets in logs and no sensitive payload logging.

## Current Status

- Code-level hardening is complete for the initial production baseline.
- Remaining items are deployment/operations and final security sign-off.
- See `docs/PRODUCTION_DEPLOY_RUNBOOK.md` for lean rollout steps.

## Deferred Work (after initial stable deploy)

### Analytics feature revisit
- Option A: PostHog SDK for product analytics with low maintenance.
- Option B: Bring back internal analytics endpoints + admin dashboard if SQL-native ownership is required.

### RAG quality deepening
- Add Langfuse traces and evaluation datasets.
- Track retrieval hit quality, answer grounding, and latency budget by route.

## Implementation principle

- One shared implementation path per concern.
- No duplicate middleware logic.
- No duplicate error formats.
- No extra tools until baseline stack is stable.
