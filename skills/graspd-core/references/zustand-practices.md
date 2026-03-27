# Zustand Practices (Deep Reference)

Last reviewed: 2026-03-27
Project baseline: Zustand 5.0.x, React 19.2, TypeScript 5.9

## Scope

This file defines how to use Zustand as UI/client-state only in this repository.

## Store Architecture

- Organize by feature slices, not by technical type buckets.
- Keep one to a few coherent stores; avoid both mega-monolith and tiny-store explosion.
- Keep actions colocated with state they mutate.
- Keep business/domain logic outside UI component files.

### Slice Composition Pattern

- Create typed slices with explicit state and actions.
- Compose slices in a root store.
- Keep cross-slice reads explicit and minimal.

## Selector and Re-render Strategy

- Subscribe narrowly: select only needed fields/actions.
- Prefer atomic selectors over selecting whole objects.
- Use shallow equality for grouped selections when needed.
- Never call the hook without selector in performance-sensitive components.

## Middleware Usage and Order

- `persist`: only for state that should survive reloads.
- `devtools`: development-only introspection.
- `immer`: only when nested immutable updates become noisy.
- `subscribeWithSelector`: for non-React side effects or transient subscriptions.

Middleware ordering rule:

- Wrap middleware intentionally and consistently; keep `devtools` outermost for visibility.
- Apply middleware at combined store boundary, not inside individual slices.

## Persistence and Hydration

- Persist only safe, non-sensitive values.
- Version persisted state and provide migrations for shape changes.
- Expect hydration lag; build UI that tolerates pre-hydration defaults.
- Do not persist auth secrets/tokens in Zustand storage.

## Anti-Patterns

- Storing server cache data in Zustand (belongs in Query).
- Single giant global store for all concerns.
- Unbounded persistence of large objects.
- Direct mutation without proper immutable pattern or middleware support.
- Selectors returning fresh object literals on every render in hot paths.

## Testing Guidance

- Test actions and resulting state transitions as pure store behavior.
- Reset store state between tests to prevent leakage.
- Test persistence migrations for each version bump.
- Cover edge cases: rapid toggles, concurrent action calls, hydration defaults.

## AI Generation Rules (Enforced)

1. Keep server state in TanStack Query, not Zustand.
2. Use typed selectors, never broad subscriptions by default.
3. Keep actions deterministic and side-effect boundaries explicit.
4. Persist only minimal, non-sensitive, versioned data.
5. Do not define middleware inside slices.
6. Keep `devtools` enabled only in dev contexts.
7. Add tests for each non-trivial action path.
8. Avoid closure bugs by reading current state safely inside actions.

## Pointers

- Official docs: https://zustand.docs.pmnd.rs
- Repository guidance: https://github.com/pmndrs/zustand
