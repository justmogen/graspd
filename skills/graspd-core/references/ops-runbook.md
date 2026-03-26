# Ops Runbook

Use this single runbook for setup, environment keys, curriculum ingest, deferred feature reintroduction, and release readiness.

## Setup and Startup

- Run backend and frontend separately in local development.
- Verify required environment values before first boot.
- Run lint and typecheck before integration verification.

## Environment and Keys

- Keep secrets in environment management only.
- Never print full key values to logs.
- Maintain separate key values for local, staging, and production.
- Rotate keys after suspected leaks or role changes.

## Curriculum Ingest

- Validate source eligibility before ingest.
- Normalize metadata and grade mappings.
- Use curriculum-aware chunking and embeddings.
- Verify retrieval quality with representative prompts.

## Deferred Feature Reintroduction

- Revalidate interface contracts before re-enabling modules.
- Use staged rollout and feature flags when risk is medium or high.
- Add integration checks for auth, ownership, and persistence behavior.

## Release Readiness

- Ensure lint, typecheck, and build pass.
- Confirm critical integration paths are healthy.
- Verify migration readiness and rollback notes.
- Confirm no secrets are present in changed files.
