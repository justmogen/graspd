# Implementation Playbook

This is the only active docs contract for implementation planning and AI behavior.

## Goal

Keep a minimal but production-ready Copilot setup with reusable standards, strong security defaults, and clear architecture direction.

## Minimal Contract

- Always-on bootstrap: `.github/copilot-instructions.md`
- One scoped instructions file: `.github/instructions/core.instructions.md`
- One operational skill: `skills/graspd-core/SKILL.md`
- One skill runbook: `skills/graspd-core/references/ops-runbook.md`

## Architecture Standard

- Backend target split: `src/platform`, `src/domains`, `src/api`.
- Platform capabilities do not live inside feature folders.
- Domain services consume platform interfaces and avoid direct provider coupling.
- Prompts are capability-scoped, not feature-scoped.
- Avoid direct cross-feature imports.

## Engineering Standard

- Use strict TypeScript and avoid `any` unless unavoidable.
- Backend uses Drizzle ORM and `AppError` patterns.
- Frontend keeps server state in TanStack Query and UI state in Zustand.
- Use design tokens instead of hardcoded visual values.
- Validate untrusted input and enforce resource authorization.
- Never expose secrets and never commit environment files.

## Security Standard (OWASP-Aligned)

API authorization:
Enforce per-resource ownership checks and function-level authorization.
Reject unauthenticated and unauthorized access with safe responses.

Input and injection safety:
Validate all input with schema-first validation and allowlists.
Use parameterized database access and avoid dynamic query concatenation.

Data protection:
Minimize exposed fields in API responses and redact sensitive logs.
Encrypt sensitive data in transit and at rest where applicable.

Availability and abuse controls:
Use request size limits, rate limiting, pagination, and timeouts.
Apply idempotency and replay protections on sensitive operations.

Third-party and AI integration:
Treat external API and model outputs as untrusted until validated.
Apply allowlist-based tool usage and explicit confirmation for risky operations.

## Ongoing Implementation Checklist

- [ ] Layer boundaries remain clean and enforced in new code.
- [ ] API boundary validation and authorization are present on changed endpoints.
- [ ] Migration and schema changes are forward-only and reviewed for rollback.
- [ ] Integration checks cover changed critical paths.
- [ ] Docs in `docs/` remain implementation-focused and actively maintained.

## Validation Checklist

- [ ] VS Code Chat Diagnostics shows `.github/copilot-instructions.md` loaded.
- [ ] Diagnostics shows `.github/instructions/core.instructions.md` loaded on backend and frontend edits.
- [ ] Operational setup and release workflows are handled through `skills/graspd-core/SKILL.md`.
