# Graspd AI Bootstrap Instructions

Always apply these rules for this repository.

## Mandatory First Step

Before making edits, read:

- [implementation playbook](../docs/implementation/agent-system/IMPLEMENTATION_PLAYBOOK.md)

## Architecture and Quality Baseline

- Keep platform capabilities separate from feature domains.
- Prefer backend split: `src/platform`, `src/domains`, `src/api`.
- Use strict TypeScript and avoid `any` unless unavoidable.
- Backend uses `AppError` patterns and Drizzle ORM.
- Frontend uses design tokens, not hardcoded style values.
- Validate untrusted input at API boundaries.
- Never expose secrets or commit `.env` files.

## Operational Flows

For setup, deploy, release, environment bootstrap, or ingest tasks, use:

- [skills/graspd-core/SKILL.md](../skills/graspd-core/SKILL.md)

## Scope Notes

- Backend conventions: `backend/`
- Frontend conventions: `frontend/`
- OpenMAIC is treated as external unless explicitly requested.
