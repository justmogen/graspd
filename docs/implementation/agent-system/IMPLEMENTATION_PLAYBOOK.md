# Agent Instruction System Playbook

This doc is operational. It is intended to be edited during rollout and deleted when work is complete.

## Objective

Create a minimal, deterministic, production-ready instruction system that loads reliably in VS Code Copilot chat and stays compatible with Codex, Gemini, and Claude workflows.

## Current Contract

- Always-on bootstrap: `.github/copilot-instructions.md`
- Targeted task rules: `.github/instructions/*.instructions.md`
- Reusable operational skill: `skills/graspd-core/SKILL.md`
- Human-editable implementation references: `docs/implementation/agent-system/references/*`
- Archived raw scraped context: `docs/stack-references/raw-context/*`

## Rollout Steps

- [x] Add repository bootstrap instructions.
- [x] Add scoped instructions by task surface.
- [x] Add operational skill root and SOP references.
- [ ] Validate loaded instructions in VS Code Chat Diagnostics.
- [ ] Archive or remove duplicate root instruction docs after team signoff.
- [ ] Add org-level instructions if your GitHub org requires shared policy.

## Validation Checklist

- [ ] In VS Code Chat, open Diagnostics and confirm `.github/copilot-instructions.md` is loaded.
- [ ] Confirm at least one `.instructions.md` file is loaded when editing backend files.
- [ ] Confirm at least one `.instructions.md` file is loaded when editing frontend files.
- [ ] Confirm task responses reference the relevant `docs/implementation/agent-system/references` files.
- [ ] Confirm no workflow depends on `.context` folder anymore.

## Hard-Cut Decision Template

Use this section when you are ready to remove duplicate instruction files.

Decision date:
Owner:
Scope:

Files to archive:

- `AGENTS.md`
- `CLAUDE.md`
- `GEMINI.md`
- `INTEGRATION_GUIDE.md`
- `backend/AGENTS.md` and `frontend/AGENTS.md` only if equivalent `.instructions.md` coverage exists

Archive destination:

- `docs/agent-archive/`

## Recommended Next Iteration

- Add folder-specific rules for `backend/src/platform/**` and `backend/src/domains/**` as you complete the RAG split.
- Add prompt files for repeated workflows (`release`, `db migration review`, `incident hotfix`).
- Add one custom security-review agent mode after base instruction stability is verified.
