# Graspd AI Bootstrap Instructions

Always apply these rules for this repository.

## Mandatory First Step

Before making edits, read the relevant reference file based on task type:

- Routing or navigation changes: [router.md](../docs/implementation/agent-system/references/router.md)
- Database schema, migrations, or queries: [db.md](../docs/implementation/agent-system/references/db.md)
- Styling or design token work: [tailwind.md](../docs/implementation/agent-system/references/tailwind.md)
- Zustand and TanStack Query state work: [state.md](../docs/implementation/agent-system/references/state.md)
- AI, prompt, retrieval, and model integration work: [ai-stack.md](../docs/implementation/agent-system/references/ai-stack.md)
- Security-sensitive work (auth, secrets, uploads, external input): [security.md](../docs/implementation/agent-system/references/security.md)

If multiple categories apply, read all matching references before implementation.

## Architecture Direction

- Keep platform capabilities separate from feature domains.
- Prefer this target backend split: `src/platform`, `src/domains`, `src/api`.
- Feature/domain code consumes stable platform interfaces.
- Avoid direct cross-feature imports.
- Keep prompts capability-scoped, not feature-scoped.

## Quality and Safety Baseline

- Use strict TypeScript patterns and avoid `any` unless unavoidable.
- Backend: use `AppError` patterns and Drizzle ORM instead of raw SQL.
- Frontend: use design tokens, not hardcoded color values.
- Never expose secrets or commit `.env` files.
- Validate untrusted input at API boundaries.

## Operational Flows

For setup, deploy, release, environment bootstrap, or ingest SOP tasks, use:

- [skills/graspd-core/SKILL.md](../skills/graspd-core/SKILL.md)

## Monorepo Scope Notes

- Backend conventions: `backend/`
- Frontend conventions: `frontend/`
- OpenMAIC is an external subproject and should not be used as the default convention source unless explicitly requested.
