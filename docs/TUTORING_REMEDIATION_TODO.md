# Tutoring Remediation TODO (Critical and Moderate)

Execution model: complete one checklist item at a time, with tests and acceptance checks before moving on.

## Phase 0 - Foundation

- [ ] Approve and freeze mode policy: dashboard/home defaults to `deep_dive`, explicit `quickfire` must persist.
- [ ] Approve unified frontend error pipeline contract (`ApiError` -> `UiError` -> notifier).
- [ ] Define dedupe rules for toast notifications (key + time window).
- [ ] Define authoritative conversation DTO contract (backend transport schema).
- [ ] Add implementation notes to runbook for cancellation and notifier behavior.

## Phase 1 - Critical

### C1 Timeout Cancellation

- [x] Add request abort/cancellation signal wiring in timeout middleware.
- [x] Propagate cancellation signal through tutoring/retrieval execution path.
- [x] Guard detached persistence from running after timeout/abort.
- [x] Add essential unit tests for timeout/abort behavior.
- [ ] Add one minimal integration test for no post-timeout writes (only if regressions appear).
- [ ] Acceptance check: timed-out requests do not continue heavy work or side effects.

### C2 Mode Contract Consistency

- [x] Add explicit mode to ask tutoring validated contract.
- [x] Replace hard-coded `deep_dive` auto-create with validated mode value.
- [x] Update frontend tutoring sender to always pass selected mode.
- [x] Add tests for `deep_dive` and `quickfire` create/ask parity.
- [x] Acceptance check: persisted conversation mode always matches selected mode.

### C3 Tutoring Async Race Safety

- [x] Replace module-level globals with keyed in-flight state in store.
- [x] Add request id/version guards for all async callbacks.
- [x] Ensure abort affects only the intended active request.
- [x] Add essential race-focused helper tests for keying and active-request guards.
- [x] Acceptance check: no stale stream updates or duplicate creates under rapid interactions.

### C4 Deterministic Pagination and Truncation

- [x] Implement composite cursor semantics (`createdAt` + `id`).
- [x] Update queries to deterministic ordering and boundary filters.
- [x] Update truncation boundary to id-safe deterministic logic.
- [x] Add essential deterministic truncation helper tests.
- [x] Acceptance check: no duplicate/skip pages and no over-deletion.

## Phase 2 - Moderate

### M1 Centralized Frontend Error and Toast Handling

- [x] Extend notifier with typed severity and dedupe key support.
- [x] Replace silent catches in tutoring flows with explicit error handling policy.
- [x] Route axios/query/stream/store failures through one reusable translator.
- [x] Remove duplicate ad hoc error emissions and console-only handling in UX-critical paths.
- [x] Add essential tests for toast dedupe and severity behavior.
- [x] Acceptance check: one consistent reusable notification path and no duplicate toasts.

### M2 DTO Contract Alignment

- [ ] Freeze backend conversation response DTO in transport layer.
- [ ] Align frontend `Conversation` and message types to transport DTO.
- [ ] Add contract validation tests in backend and consumer decoding tests in frontend.
- [ ] Acceptance check: contract drift is caught in CI before runtime.

### M3 Detached Side-effect Observability

- [ ] Add structured lifecycle logs for detached persistence jobs.
- [ ] Add retry and terminal-failure metrics/events with correlation ids.
- [ ] Add alert thresholds for repeated terminal failures.
- [ ] Acceptance check: every detached flow has observable terminal status.

## Gate Before Each Merge

- [ ] Relevant unit/integration tests added and passing.
- [ ] No new lint/typecheck errors in changed packages.
- [ ] No duplicate error messaging introduced.
- [ ] Architecture layering preserved (`platform`, `domains`, `api`; frontend shared libs reused).
