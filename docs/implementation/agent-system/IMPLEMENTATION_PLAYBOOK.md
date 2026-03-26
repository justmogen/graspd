# Implementation Playbook

This is the only active docs contract for implementation planning and AI behavior.

## Goal

Keep a minimal but production-ready Copilot setup with very few files, strict security defaults, and clear architecture direction.

## Minimal Contract

- Always-on bootstrap: `.github/copilot-instructions.md`
- One scoped instructions file: `.github/instructions/core.instructions.md`
- One operational skill: `skills/graspd-core/SKILL.md`
- One skill runbook: `skills/graspd-core/references/ops-runbook.md`

## Architecture Rules

- Backend target split: `src/platform`, `src/domains`, `src/api`.
- Platform capabilities do not live inside feature folders.
- Domain services consume platform interfaces and avoid direct provider coupling.
- Prompts are capability-scoped, not feature-scoped.
- Avoid direct cross-feature imports.

## Engineering Rules

- Use strict TypeScript and avoid `any` unless unavoidable.
- Backend uses Drizzle ORM and `AppError` patterns.
- Frontend keeps server state in TanStack Query and UI state in Zustand.
- Use design tokens instead of hardcoded visual values.
- Validate untrusted input and enforce resource authorization.
- Never expose secrets and never commit environment files.

## Active Implementation Board

- [ ] Continue platform extraction from legacy RAG feature layout.
- [ ] Normalize domain boundaries for tutoring, conversation, and curriculum.
- [ ] Add integration checks around retrieval quality and auth-sensitive flows.
- [ ] Remove remaining docs that are not part of active implementation work.

## Validation Checklist

- [ ] VS Code Chat Diagnostics shows `.github/copilot-instructions.md` loaded.
- [ ] Diagnostics shows `.github/instructions/core.instructions.md` loaded on backend and frontend edits.
- [ ] Operational setup and release workflows are handled through `skills/graspd-core/SKILL.md`.
