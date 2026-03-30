# Tutoring Critical and Moderate Remediation Blueprint

This plan converts the recent tutoring architecture audit into an implementation-ready rollout that can be shipped safely in phases.

## Scope and Intent

- Scope: critical and moderate findings across tutoring backend, tutoring frontend, and cross-stack contracts.
- Primary objective: production-safe behavior under load and failure, with one reusable error experience in frontend.
- Constraint: keep edits surgical and compatible with current layered architecture (`platform`, `domains`, `api`).

## Guiding Principles

- One error contract from backend to frontend UI.
- One frontend notification pipeline (no duplicate toasts, no ad hoc console-only failures).
- Deterministic conversation ordering and truncation semantics.
- Explicit cancellation and lifecycle controls for long-running async flows.
- Mode semantics are product-consistent: `deep_dive` is the dashboard/home tutoring mode for now.

## Critical Items

### C1. Request Timeout Without True Cancellation (Backend)

Problem
- `request-timeout` currently emits a timeout error but does not propagate cancellation to downstream async work.
- Risk: expensive retrieval/model calls continue after response timeout, causing resource leaks and side effects.

Primary target files
- `backend/src/middleware/request-timeout.ts`
- `backend/src/features/rag/*` and any path consuming long-running async work
- `backend/src/domains/tutoring/tutoring.service.ts`

Remediation
1. Add request-scoped abort signal support in Express request context (or equivalent request cancellation token).
2. On timeout or closed connection, abort the signal and ensure downstream calls check and stop.
3. Guard post-timeout side effects (persistence, retries, title generation) behind cancellation checks.
4. Add standardized timeout metadata to logs/errors for observability.

Phased rollout steps
1. Introduce cancellation primitives in middleware and request typings.
2. Thread signal through tutoring and retrieval call chain.
3. Apply cancellation guards in persistence/retry paths.
4. Roll out behind a feature flag if needed, then remove flag after validation.

Test strategy
- Unit: middleware sets cancellation state on timeout and `close` event.
- Unit: domain functions bail out when signal is aborted.
- Integration: simulate long-running ask, force timeout, assert no additional writes/events after timeout.
- Regression: normal requests still complete and persist correctly when no timeout.

Acceptance criteria
- After timeout, no additional DB writes for the timed-out request.
- Retrieval/model execution is observably aborted within bounded time.
- Timeout responses are consistent and include request correlation id.
- No increase in duplicate persistence events during load tests.

### C2. Mode Contract Mismatch (`deep_dive` Forced on Auto-create)

Problem
- Auto-created conversations in tutoring service are currently hard-coded to `deep_dive`.
- Risk: persisted mode can diverge from user-selected mode (`quickfire`), causing data and UX inconsistency.

Primary target files
- `backend/src/domains/tutoring/tutoring.service.ts`
- Related DTO/schemas in tutoring and conversation APIs
- `frontend/src/features/tutoring/store/tutoring-store.ts`

Remediation
1. Extend ask tutoring contract to include explicit `mode` where applicable.
2. When creating conversation from ask flow, persist the requested mode, not a hard-coded value.
3. Enforce server-side allowlist and defaults: if mode missing, default to current product policy (`deep_dive` home/dashboard) until changed.
4. Ensure mode appears consistently in all conversation list/detail payloads.

Phased rollout steps
1. Add mode to validated request schema and domain input.
2. Update auto-create path to use validated mode.
3. Update frontend sender to pass store mode explicitly.
4. Backfill tests and monitor for mixed-mode anomalies.

Test strategy
- Unit: ask flow with `quickfire` creates `quickfire` conversation.
- Unit: ask flow with missing mode applies default policy and logs decision.
- Integration: end-to-end ask in each mode returns and persists matching mode.
- Contract test: frontend payload and backend schema remain aligned.

Acceptance criteria
- Persisted conversation mode equals selected mode for all new conversations.
- No hard-coded mode remains in tutoring auto-create path.
- Dashboard/home default behavior is explicit, documented, and enforced by schema defaults.

### C3. Async Race Conditions in Tutoring Store and Globals

Problem
- Module-level globals (`messageCache`, `activeAbortController`, `pendingConversationCreation`) and mixed async paths can race under rapid interactions.
- Risk: stale updates, duplicate creates, wrong conversation attachments, and lost UI state.

Primary target files
- `frontend/src/features/tutoring/store/tutoring-store.ts`
- `frontend/src/features/rag/api/rag-stream.ts`

Remediation
1. Move per-conversation in-flight state into store-managed keyed state (not process-global mutable vars).
2. Use request/version tokens consistently for all async mutations, not only restore path.
3. Standardize lifecycle transitions: `idle -> creating -> streaming -> completed|aborted|failed`.
4. Ensure stop/abort only affects the active request for that conversation.

Phased rollout steps
1. Introduce typed in-flight state model and action reducers.
2. Replace global mutable vars with stateful maps keyed by conversation or request id.
3. Gate callbacks (`onToken`, `onDone`, `onError`) by active request id.
4. Remove obsolete globals and clean dead branches.

Test strategy
- Unit: rapid send/stop/send does not cross-write tokens between requests.
- Unit: simultaneous restore and send keep final state deterministic.
- Integration: repeated quick submits create at most one conversation per intent.
- E2E: mobile + desktop behavior under rapid interaction remains stable.

Acceptance criteria
- No stale stream chunks rendered after newer request becomes active.
- Conversation creation is de-duplicated deterministically.
- Abort only stops intended request and leaves store in consistent terminal state.

### C4. Non-deterministic Pagination/Truncation Boundaries

Problem
- Pagination and truncation currently rely on timestamp-only boundaries (`createdAt`).
- Risk: ties on equal timestamps can skip, duplicate, or over-delete records.

Primary target files
- `backend/src/features/conversation/conversation.service.ts`

Remediation
1. Use deterministic composite ordering and cursoring (`createdAt`, `id`) for pagination.
2. Use id-based or tuple-based truncation boundary, never timestamp-only broad delete.
3. Define and document cursor encoding/decoding contract.
4. Add regression tests for equal-timestamp records.

Phased rollout steps
1. Introduce new cursor format and backward-compatible decoding.
2. Update query ordering and where clauses for strict deterministic behavior.
3. Update truncation to target exact branch semantics.
4. Remove deprecated cursor path after transition period.

Test strategy
- Unit: pagination with equal timestamps has stable order and no duplicates.
- Unit: truncation from message id deletes correct suffix only.
- Integration: cursor resume returns contiguous pages without drift.
- Data migration test: old cursors still function during rollout window.

Acceptance criteria
- Cursor pagination is deterministic across repeated runs.
- Truncation never deletes messages older than selected boundary.
- No duplicate or missing rows across multi-page fetch.

## Moderate Items

### M1. Frontend Error Handling Fragmentation and Silent Catches

Problem
- Error notifier exists but usage is inconsistent; several paths still swallow errors or rely on `console.error`.
- Risk: hidden failures, duplicate user messaging, and non-uniform UX.

Primary target files
- `frontend/src/lib/error-notifier.ts`
- `frontend/src/components/shared/global-error-notifier.tsx`
- `frontend/src/lib/api-client.ts`
- `frontend/src/lib/query-provider.tsx`
- `frontend/src/features/tutoring/**/*` (hooks/store/api)

Remediation
1. Establish one frontend error pipeline:
   - normalize error -> classify -> decide user visibility -> emit toast/notice once.
2. Add dedupe/throttle policy (same error code+source within window emits once).
3. Replace silent catches with explicit handling:
   - expected abort/cancel: no toast
   - user-actionable failures: toast
   - developer diagnostics: structured logger.
4. Define reusable error utility contracts and enforce usage in tutoring feature.

Senior SWE setup target state
- Shared `AppErrorEnvelope` and `UiError` mapping util.
- One global notifier component for toasts/banners.
- Feature code only emits typed notices through helper (no raw ad hoc toasts).
- Query, axios, streaming, and store all route through same translator.

Phased rollout steps
1. Define typed error categories and dedupe policy in lib.
2. Upgrade notifier to toast semantics (severity, dedupe key, action text, ttl).
3. Migrate tutoring hooks/store first; then other features.
4. Add lint guardrails or conventions doc to prevent regressions.

Test strategy
- Unit: error translator maps backend codes to user-safe messages.
- Unit: dedupe prevents repeated identical toasts in burst failures.
- Integration: API, query, and stream errors all surface through one notifier path.
- UX test: aborted streams do not show noisy errors.

Acceptance criteria
- No silent catch blocks remain in tutoring critical paths unless explicitly justified.
- Duplicate toasts are suppressed by policy.
- All user-visible errors are rendered through one reusable notifier component.
- Error messages are consistent, safe, and actionable.

### M2. Frontend/Backend DTO Contract Drift (Conversation Shape)

Problem
- Frontend `Conversation` typing expects fields that may not be present or guaranteed by backend response contract.
- Risk: runtime assumptions, weak compile-time safety, hidden nullability bugs.

Primary target files
- `frontend/src/lib/conversation-api.ts`
- `backend/src/features/conversation/*` (controller/service response mapping)

Remediation
1. Define explicit shared response schema shape (OpenAPI/Zod-or-equivalent boundary contract).
2. Align frontend interfaces with backend transport DTOs, not DB models.
3. Add compile-time and runtime validation at API boundary.

Phased rollout steps
1. Freeze authoritative conversation DTO in backend transport layer.
2. Update frontend types and mappers to consume DTO exactly.
3. Add contract tests and CI checks on mismatch.

Test strategy
- Contract test: backend response validates against exported schema.
- Frontend unit: decoding rejects malformed payload and surfaces typed error.
- Integration: conversation list and restore flows pass with strict typing.

Acceptance criteria
- Frontend no longer assumes fields absent from backend payload.
- Contract changes fail fast in CI through schema/type tests.
- Conversation UI behavior remains unchanged for valid responses.

### M3. Fire-and-forget Side Effects Without Structured Outcome Tracking

Problem
- Some async work is intentionally detached; failures may be under-reported or inconsistent for retries.
- Risk: silent data consistency issues and poor operability.

Primary target files
- `backend/src/domains/tutoring/tutoring.service.ts`
- `backend/src/features/conversation/conversation.service.ts`

Remediation
1. Add explicit async job outcome logging with request and conversation correlation ids.
2. Distinguish expected transient retry states from terminal failure.
3. Ensure detached workflows can be inspected via logs/metrics.

Phased rollout steps
1. Add structured events around detached persistence lifecycle.
2. Emit success/failure counters and retry metadata.
3. Add alert threshold for repeated terminal failures.

Test strategy
- Unit: retry path logs expected event states.
- Integration: forced downstream failure produces observable terminal event.

Acceptance criteria
- Every detached persistence flow has traceable terminal status.
- Operations can identify failed exchanges without manual code inspection.

## Cross-Cutting Product Alignment

### Deep Dive as Home/Dashboard Mode (Current Policy)

Policy
- For now, home/dashboard tutoring experience defaults to `deep_dive`.
- `quickfire` remains user-selectable and must persist end-to-end when selected.

Implementation notes
- Encode default in one place (request schema/default resolver), not scattered literals.
- Route-level defaults (dashboard/home) should feed initial frontend store mode.
- Backend must never override explicit client mode unless invalid.

Acceptance criteria
- Dashboard/home load starts in `deep_dive` by default.
- Switching to `quickfire` persists and is respected by conversation creation and ask flows.

## Rollout Plan (Execution Order)

### Phase 0 - Foundation (1 sprint)
- Finalize error contract and mode policy docs.
- Add DTO contract tests scaffold.
- Add request cancellation plumbing design.

### Phase 1 - Critical Stability (1 to 2 sprints)
- Deliver C1, C2, C3, C4 with migration-safe changes.
- Add integration tests for timeout, mode persistence, and deterministic pagination.

### Phase 2 - Moderate Consistency (1 sprint)
- Deliver M1 and M2 with reusable frontend patterns.
- Deliver M3 observability enhancements.

### Phase 3 - Hardening and Cleanup (ongoing)
- Remove deprecated cursor paths and temporary compatibility code.
- Add dashboards/alerts for timeout cancellations and detached flow failures.
- Run load and chaos-style validation on tutoring endpoints.

## Test Matrix Summary

- Unit tests
  - middleware cancellation
  - mode defaulting and validation
  - cursor encode/decode determinism
  - error translation and toast dedupe
- Integration tests
  - ask streaming timeout cancellation
  - conversation create/list/truncate determinism
  - restore/send race scenarios
- E2E tests
  - user switches mode on dashboard/home and sees consistent behavior
  - user sees one actionable toast on failure, not duplicates

## Exit Criteria for Production Sign-off

- All Critical acceptance criteria are met and verified in CI.
- Moderate items M1 and M2 are complete; M3 has minimum observability baseline shipped.
- No unresolved high-severity regressions in tutoring flow load tests.
- Runbook updated with new cancellation and error-notification behavior.
