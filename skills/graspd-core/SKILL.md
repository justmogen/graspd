# Graspd Core Operational Skill

## Purpose

Reusable operational SOP skill for setup, environment bootstrap, curriculum ingest, deferred feature reintroduction, and release checks.

## When To Use

Use this skill when tasks are operational and process-heavy rather than code-only implementation.

## Execution Contract

1. Identify the operational flow requested.
2. Read the matching reference document in `skills/graspd-core/references/`.
3. Execute steps in order, stopping on any safety or security violation.
4. Report outcomes, blockers, and rollback steps.

## References

- [startup-modes.md](references/startup-modes.md)
- [env-and-keys.md](references/env-and-keys.md)
- [deferred-feature-reintroduce.md](references/deferred-feature-reintroduce.md)
- [ingest-curriculum.md](references/ingest-curriculum.md)
- [release-checklist.md](references/release-checklist.md)

## Safety Constraints

- Never expose or print secrets.
- Never commit environment files.
- Validate production-impacting operations before execution.
- Prefer reversible operations and explicit rollback notes.
