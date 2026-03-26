# Agent System Reference

This folder contains the active implementation contract for AI instruction loading in this repository.

## What Loads Automatically in VS Code Copilot

- `.github/copilot-instructions.md`
- `.github/instructions/*.instructions.md`
- `AGENTS.md` and `CLAUDE.md` if enabled in settings

## Recommended VS Code Settings

Use workspace settings or user settings:

```json
{
  "chat.useAgentsMdFile": true,
  "chat.useClaudeMdFile": true,
  "chat.includeApplyingInstructions": true,
  "chat.includeReferencedInstructions": true,
  "chat.useCustomizationsInParentRepositories": true
}
```

## Verification Flow

- Open Chat view.
- Open chat diagnostics.
- Confirm `.github/copilot-instructions.md` appears.
- Confirm one or more `.instructions.md` files appear when editing relevant files.

## File Roles

- `IMPLEMENTATION_PLAYBOOK.md`: rollout plan and validation checklist.
- `references/`: concise task-routed standards used by instructions.
- `docs/stack-references/raw-context/`: archived raw source material from old `.context` folder.

## Cleanup Policy

After one sprint of stable behavior:

- Archive duplicate root docs (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `INTEGRATION_GUIDE.md`) into `docs/agent-archive/`.
- Keep only files that are actively loaded by your tooling.
