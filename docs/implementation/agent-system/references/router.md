# Router Reference

## Scope

Use this reference for route creation, route refactors, navigation guards, and route-level data loading.

## Core Rules

- Use TanStack Router file-based conventions already present in the app.
- Keep route modules focused on routing and page assembly, not heavy business logic.
- Co-locate route-specific loaders and validation with route definitions.
- Prefer typed route params and search params.
- Keep navigation side effects explicit.

## Production Checks

- Route changes preserve deep-link behavior.
- Protected routes enforce auth checks.
- Route-level data loading handles loading and error states.
- No route introduces circular import chains.
