# Engineering Standards

## Stack Baseline

- Node.js 20+
- TypeScript strict mode
- Backend: Express + Drizzle + Supabase PostgreSQL
- Frontend: React + Vite + TanStack Router + TanStack Query + Zustand + Tailwind

## Quality Gates

Run before merge:

- `pnpm lint`
- `pnpm format:check`
- `pnpm typecheck`

## Backend Rules

- Use `AppError` patterns for typed operational errors.
- Keep business logic in services, transport concerns in controllers.
- Use Drizzle ORM for DB interactions.
- Validate authorization and resource ownership.

## Frontend Rules

- Keep components small and composable.
- Keep server state in TanStack Query and UI state in Zustand.
- Use design tokens instead of hardcoded colors.

## Security Rules

- Never commit `.env` files.
- Never print secrets in logs or responses.
- Validate all external and user-provided input.
