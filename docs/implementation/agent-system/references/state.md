# State Management Reference

## Scope

Use this reference for Zustand store changes and TanStack Query integration work.

## Core Rules

- Server state belongs in TanStack Query.
- UI and ephemeral interaction state belongs in Zustand.
- Keep query keys stable and descriptive.
- Keep mutation side effects explicit and invalidate or update query caches deliberately.
- Avoid duplicating server state in local stores unless needed for UX latency hiding.

## Production Checks

- Query invalidation strategy is clear and minimal.
- Store changes do not create stale or conflicting sources of truth.
- Error and retry behavior is intentional for user-critical paths.
