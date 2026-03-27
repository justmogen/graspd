# Ops Runbook

Use this single runbook for setup, security baseline, migrations, integration checks, and release readiness.

## Phase 0: Discovery and Preconditions

- Confirm target environment: local, staging, or production.
- Detect existing configuration files and running services.
- Identify state-changing actions required for the task.
- Confirm backup or rollback readiness before risky operations.

## Phase 1: Setup and Startup

- Run backend and frontend separately in local development.
- Verify required environment values before first boot.
- Run lint and typecheck before integration verification.

## Phase 2: Security Baseline Verification

- Keep secrets in environment management only.
- Never print full key values to logs.
- Maintain separate key values for local, staging, and production.
- Rotate keys after suspected leaks or role changes.

OWASP-aligned checks:

- Ensure authentication and per-resource authorization are enforced.
- Validate untrusted input with schema and allowlist checks.
- Confirm injection-safe data access patterns.
- Confirm response field minimization and sensitive-data redaction.
- Confirm rate limiting, request limits, and timeout controls.
- Confirm external API and model outputs are validated before use.

## Phase 3: Database and Migration Operations

- Use forward-only migrations.
- Validate migration impact on indexes and high-traffic queries.
- Execute migration verification checks before promotion.
- Document rollback strategy as follow-up migration or controlled revert plan.

## Phase 4: Integration and Quality Gates

- Run lint, typecheck, and build gates.
- Run integration tests for affected critical paths.
- Verify auth-sensitive and data-sensitive paths explicitly.
- Confirm monitoring and alerting hooks are intact for changed surfaces.

## Phase 5: Release and Rollback Readiness

- Confirm release owner and approval path.
- Confirm rollback command path and verification steps.
- Confirm no secrets are present in changed files.
- Record known risks, mitigations, and post-release checks.
