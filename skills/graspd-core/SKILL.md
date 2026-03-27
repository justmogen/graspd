# Graspd Core Operational Skill

## Purpose

Single operational skill for setup, environment bootstrap, migrations, integration checks, and release readiness.

## When To Use

Use this skill when work is operational and workflow-heavy rather than feature implementation.

## Core Rules

- Move one phase at a time.
- Show discovered local state before proposing state changes.
- Ask for confirmation before every state-changing action.
- Prefer user-edited secret configuration instead of writing secrets automatically.
- Stop on security-policy violations and report safer alternatives.
- Include rollback notes for migration, deploy, or environment-impacting actions.

## Execution Contract

1. Identify the requested operational flow and target environment.
2. Read the consolidated runbook.
3. Execute the relevant phase sequence with confirmations.
4. Validate outcomes with explicit checks.
5. Report outcomes, blockers, risks, and rollback path.

## Phases

0. Discovery and Preconditions
1. Local Setup and Startup
2. Security Baseline Verification
3. Database and Migration Operations
4. Integration and Quality Gates
5. Release and Rollback Readiness

## Runbook

- [ops-runbook.md](references/ops-runbook.md)

## Deep Tool References

- [react-practices.md](references/react-practices.md)
- [zustand-practices.md](references/zustand-practices.md)
- [tanstack-query-practices.md](references/tanstack-query-practices.md)
- [drizzle-practices.md](references/drizzle-practices.md)

## Usage Contract For Deep References

- Use `react-practices.md` when changing React component logic, hooks, or rendering behavior.
- Use `zustand-practices.md` when creating/updating stores, selectors, or persistence logic.
- Use `tanstack-query-practices.md` when touching server-state fetch/mutation/cache logic.
- Use `drizzle-practices.md` when touching schema, migrations, transactional writes, or query patterns.
- If guidance conflicts with existing repository code, prefer repository conventions and explain deviations.

## Safety Constraints

- Never expose or print secrets.
- Never commit environment files.
- Validate production-impacting operations before execution.
- Prefer reversible operations and explicit rollback notes.
