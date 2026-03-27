# Graspd AI Bootstrap Instructions

Always apply these rules for this repository.

## Mandatory First Step

For setup, deploy, environment, migration, and release workflows, use:

- [skills/graspd-core/SKILL.md](../skills/graspd-core/SKILL.md)

## Architecture and Quality Baseline

- Keep platform capabilities separate from feature domains.
- Prefer backend split: `src/platform`, `src/domains`, `src/api`.
- Use strict TypeScript and avoid `any` unless unavoidable.
- Backend uses `AppError` patterns and Drizzle ORM.
- Frontend uses design tokens, not hardcoded style values.
- Validate untrusted input at API boundaries.
- Never expose secrets or commit `.env` files.

## AI SWE Operational Guardrails (The "Gotchas")

- **Tool Chain Isolation:** Never execute destructive terminal commands (`rm -rf`, `drop table`) without explicit user permission.
- **Dependency Vetting:** Always verify `package.json` before installing new dependencies to ensure you aren't adding redundant or deprecated libraries.
- **Secret Masking:** Even in memory and chat history, explicitly redact API keys, JWTs, and db connection strings. Do not emit them in markdown blocks.
- **Git Hygiene:** Before marking a task "Complete," ensure code compiles and no test-breaking syntax errors are left behind.
- **Refactoring Scope:** Do not refactor files adjacent to the task unless explicitly asked. Stick to the scope of the problem.

## Security Baseline

- Enforce authentication and per-resource authorization checks by default.
- Use allowlist validation and schema checks for all untrusted input.
- Use parameterized data access patterns and avoid dynamic query concatenation.
- Apply resource controls: request size limits, rate limits, and pagination.
- Do not log secrets or sensitive personal data.
- Treat external API and model output as untrusted until validated.

## Scope Notes

- Backend conventions: `backend/`
- Frontend conventions: `frontend/`
- OpenMAIC is treated as external unless explicitly requested.
