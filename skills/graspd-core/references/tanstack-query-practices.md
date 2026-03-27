# TanStack Query Practices (Deep Reference)

Last reviewed: 2026-03-27
Project baseline: @tanstack/react-query 5.90.x, React 19.2

## Scope

This file defines production usage patterns for TanStack Query v5 in this repository.

## Cache and Query-Key Design

- Keys are API contracts: deterministic, hierarchical, and parameter-complete.
- Always include every fetch variable in the key.
- Use key factories to standardize invalidation and avoid ad-hoc strings.
- Keep key semantics stable across features; avoid one-off key shapes.

### Key Factory Pattern

- Root namespace by domain (`users`, `sessions`, `analytics`).
- Child keys for detail/list/filter variants.
- Keep filter objects canonical (same shape, consistent field order).

## Query Defaults and Policy

Set defaults deliberately, per domain volatility:

- `staleTime`: short for volatile data, longer for static reference data.
- `gcTime`: tuned for memory profile and UX revisit behavior.
- `retry`: conservative for idempotent GETs, strict for expensive APIs.
- `refetchOnWindowFocus`: enabled where freshness matters, disabled for heavy endpoints.

Do not keep all defaults global if domains differ greatly.

## Mutations and Consistency

- Prefer invalidation-first strategy unless optimistic UX is required.
- For optimistic flows: cancel relevant queries, snapshot previous data, rollback on error.
- Keep mutation side effects narrow and explicit.
- Avoid over-broad invalidations that trigger query storms.

## Loading and Error UX

- Distinguish initial load from background refetch.
- Show stale data with subtle refresh indicators where possible.
- Centralize error shaping so UI errors are consistent and safe.
- Use boundaries where route-level fallback behavior is desired.

## Performance Patterns

- Use `select` to subscribe to minimal derived slices.
- Prefetch for known navigation paths to flatten waterfalls.
- Avoid duplicate requests via shared key conventions.
- Keep dependent queries explicit (`enabled`) rather than conditional hook calls.

## Testing Guidance

- Create a fresh QueryClient per test.
- Disable retries in tests unless testing retry behavior.
- Assert cache effects for mutation flows (invalidate/setQueryData path).
- Test race-sensitive paths: rapid retries, out-of-order mutation responses.

## Anti-Patterns

- Storing remote entities primarily in Zustand and bypassing Query cache.
- Inconsistent query keys for same endpoint.
- Blind invalidation of entire cache on every mutation.
- Using Query for purely local UI state.
- Running queries conditionally by skipping hooks instead of `enabled`.

## AI Generation Rules (Enforced)

1. Use typed key factories for all new data domains.
2. Include all fetch variables in query keys.
3. Prefer invalidation-first mutation strategy unless optimistic UX is required.
4. Use optimistic updates only with rollback context.
5. Use `enabled` for dependency gating, never conditional hooks.
6. Separate initial loading and background fetching UX.
7. Configure QueryClient defaults intentionally, not blindly.
8. Add deterministic tests with fresh QueryClient instances.

## Pointers

- Official docs: https://tanstack.com/query/latest/docs/framework/react/overview
- Migration guidance: https://tanstack.com/query/latest/docs/framework/react/guides/migrating-to-v5
- ESLint plugin rules: https://tanstack.com/query/latest/docs/eslint/eslint-plugin-query
