# Drizzle Practices (Deep Reference)

Last reviewed: 2026-03-27
Project baseline: drizzle-orm 0.45.x, drizzle-kit 0.31.x, PostgreSQL

## Scope

This file defines safe and maintainable Drizzle patterns for schema, migrations, and query usage in this repository.

## Schema Design Rules

- Use clear domain boundaries for schema files.
- Keep SQL names stable and predictable (`snake_case` tables/columns).
- Use explicit foreign keys and explicit on-delete behaviors.
- Use explicit indexes for known filter/join paths.
- Keep timestamp conventions consistent (`created_at`, `updated_at`, optional `deleted_at`).

## Migration Strategy (Forward-Only)

- Generate migration from schema changes, then review SQL before applying.
- Never rewrite old migration files after application in shared environments.
- Use fix-forward migrations for corrections.
- For risky changes, split migration into additive/backfill/constraint phases.

### Safe Change Sequencing

1. Add nullable column or table.
2. Backfill data in controlled step.
3. Add constraints (`NOT NULL`, unique, foreign keys) after backfill.
4. Remove deprecated columns only after verified rollout.

## Query and Security Patterns

- Prefer typed query builder paths over raw SQL.
- If raw SQL is needed, keep parameterization strict and localized.
- Select only columns needed for the caller to reduce exposure and payload size.
- Keep dynamic filters allowlisted; never map untrusted field names directly.

## Transactions and Idempotency

- Wrap multi-step state changes in transactions.
- Design write endpoints to be idempotent where retries are possible.
- Use conflict handlers (`onConflictDoNothing` or guarded updates) where appropriate.
- For concurrency-sensitive flows, include explicit versioning or conditional updates.

## Performance Guidance

- Use indexes aligned to actual WHERE/JOIN/ORDER BY usage.
- Prefer keyset pagination for high-volume tables where feasible.
- Avoid N+1 query shapes; choose relational query patterns or batched strategies.
- Keep query projections narrow to reduce memory and network overhead.

## Validation Boundaries

- Validate incoming API payloads with schema validation before DB calls.
- Map external DTOs to DB inputs explicitly; avoid pass-through writes.
- Keep response contracts allowlisted and minimal.

## Anti-Patterns

- Applying destructive schema changes without phased rollout.
- Blindly using `select *` for API responses.
- String-built SQL with untrusted values.
- Mixing migration and runtime backfill logic without clear observability.
- Hiding transactional writes in utility helpers without clear call-site intent.

## AI Generation Rules (Enforced)

1. Keep migrations forward-only and reviewed.
2. Sequence risky changes as additive -> backfill -> constrain.
3. Use parameterized query builder patterns by default.
4. Do not expose broad row payloads to API responses.
5. Keep dynamic filters allowlisted and typed.
6. Use transactions for multi-step writes.
7. Prefer idempotent mutation designs under retry conditions.
8. Add tests for migration-sensitive and concurrency-sensitive logic.

## Pointers

- Official docs: https://orm.drizzle.team/docs/overview
- Latest releases: https://orm.drizzle.team/docs/latest-releases
- Gotchas: https://orm.drizzle.team/docs/gotchas
- Upgrade notes: https://orm.drizzle.team/docs/upgrade-v1
