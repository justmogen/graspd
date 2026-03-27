# React Practices (Deep Reference)

Last reviewed: 2026-03-27
Project baseline: React 19.2, TypeScript 5.9

## Scope

This file is for production React patterns in this repository (Vite + React Router + TanStack Query + Zustand). It is intentionally non-Next.js.

## Architectural Boundaries

- Keep React responsible for rendering and interaction, not server-state orchestration.
- Keep server state in TanStack Query, UI/client state in Zustand/local state.
- Keep effects for external synchronization only (network, subscriptions, timers, DOM APIs).
- Keep derived values out of state; derive during render or memoize when expensive.

## High-Confidence Patterns

### 1) State placement

- Local-first: component state before global store.
- Lift state to the nearest shared ancestor when two siblings need the same value.
- Use context for low-frequency globals (theme/auth shell state), not hot-changing state.

### 2) Effects discipline

- Every reactive value used in an effect must be in the dependency array.
- If dependencies feel "too noisy", refactor code rather than muting lints.
- Always return cleanup for subscriptions/timers/observers.
- Avoid effect-driven data transformation; compute directly in render.

### 3) Component design

- Keep components pure: same props and state should produce same output.
- Prefer composition over deeply nested conditionals.
- Keep route-level components thin; move logic into hooks and domain modules.

### 4) Rendering performance

- Optimize only after profiling.
- Use memoization for expensive subtrees or stable props to memoized children.
- Avoid passing freshly created objects/functions into memoized children unless needed.
- Split large components at re-render boundaries (search input, list, panel).

### 5) Input and event handling

- Prefer controlled inputs for business-critical forms.
- Keep form parsing/validation explicit and close to boundary.
- Normalize user text before submit (trim, expected casing rules where needed).

## Security and Robustness

- Never render untrusted HTML directly.
- Treat any remote markdown/html content as untrusted until sanitized.
- Avoid exposing secret-bearing objects through debug panels or error boundaries.
- Keep error messages user-safe in UI; put detailed diagnostics in server logs only.

## Testing Guidance

- Test behavior and outcomes, not implementation details.
- Use role/label-based querying patterns for resilient tests.
- Validate loading/error/empty/success branches for each route-level component.
- Add at least one interaction test for each major form or mutation flow.

## Common AI Mistakes To Block

- Using effects for pure derived state.
- Omitting effect dependencies and suppressing lint warnings.
- Mixing global store state for ephemeral local concerns.
- Overusing memo/useMemo/useCallback without measured bottlenecks.
- Writing UI code that couples directly to raw API payload shapes.

## AI Generation Rules (Enforced)

1. Prefer local state before global store.
2. Keep server state out of component-managed effects when Query can own it.
3. No dependency suppression on `react-hooks/exhaustive-deps`.
4. No `dangerouslySetInnerHTML` without explicit sanitization path.
5. Add loading/error/empty branches for async UI.
6. Keep components focused; extract hooks for repeated logic.
7. Keep API contract mapping in data layer, not JSX.
8. Add tests for critical flows and edge states.

## Pointers

- React docs and blog: https://react.dev/blog
- Release notes/changelog pointer: https://github.com/facebook/react/releases
