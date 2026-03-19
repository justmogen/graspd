# 🎯 CLAUDE WORKFLOW GUIDE

# For Claude Code, VSCode Claude Extension, and AntiGravity IDE

**Applies To:** Claude (all IDEs)
**Models:** Claude 3.5 Sonnet, Claude 4.6 Opus, Claude Haiku
**Companion:** Read AGENTS.md first, then this file

---

## QUICK START (30 SECONDS)

1. **Always start with:** "Read AGENTS.md, then backend/AGENTS.md (or frontend/AGENTS.md)"
2. **Complex feature?** Use `/grill-me` → `/write-a-prd` → `/prd-to-issues`
3. **Implementation?** `/tdd` for backend tests, direct coding for frontend
4. **Before commit:** Run `pnpm lint && pnpm format:check`
5. **Push:** Create PR or merge to `dev`

---

## CLAUDE-SPECIFIC TOOLS & PATTERNS

### Available Skills in Claude Code

These are the primary skills Claude has access to:

| Skill               | What It Does                                      | When to Use                               |
| ------------------- | ------------------------------------------------- | ----------------------------------------- |
| **Agent**           | Spawn sub-agents (Explore, Plan, general-purpose) | Complex research, large codebase analysis |
| **EnterPlanMode**   | Design architecture before coding                 | New features, refactoring                 |
| **Skill**           | Invoke other specialized tools                    | Rarely needed (covered by Agent)          |
| **Read/Write/Edit** | File operations                                   | All coding                                |
| **Bash**            | Run commands, tests                               | Dev server, linting, builds               |
| **Grep/Glob**       | Search files                                      | Finding code patterns                     |
| **TodoWrite**       | Track task progress                               | Long multi-step work                      |
| **AskUserQuestion** | Get user input                                    | Clarification needed                      |

### When to Use Claude's Special Tools

**Use EnterPlanMode when:**

- ✅ Multi-file refactoring (new feature crosses layers)
- ✅ Architectural decision (where should this code live?)
- ✅ Unclear implementation approach

**Use Agent tool when:**

- ✅ Need to explore large codebases (use `Agent` with `subagent_type=Explore`)
- ✅ Parallelizing independent tasks
- ✅ Research-heavy work (e.g., "find all places using this pattern")

**Use TodoWrite when:**

- ✅ Multi-step tasks (5+ steps)
- ✅ Want to show progress to user
- ✅ Switching contexts frequently

---

## CLAUDE WORKFLOW FOR EACH IDE

### ✅ AntiGravity IDE (Recommended)

**Pros:**

- Claude Code's full file system integration
- Best context window usage
- All tools available

**Workflow:**

```
1. Start: "@ai Ask Claude to read AGENTS.md"
2. Plan: "Use /grill-me to clarify this feature"
3. Design: "Enter plan mode for architecture"
4. Implement: "Write code with /tdd for tests"
5. Review: "Run linting before commit"
6. Commit: "Create PR with auto-generated description"
```

### ✅ VSCode Claude Extension

**Pros:**

- Inline editing with Cmd+K
- File tree context
- Good for small changes

**Limitations:**

- Smaller context window
- Limited file navigation
- Can't spawn agents easily

**Workflow:**

```
1. Open sidebar: Click Claude icon
2. Ask: "Read AGENTS.md and [backend|frontend]/AGENTS.md"
3. Use Cmd+K for inline edits
4. Ask in chat for larger refactors
5. Terminal: Run tests manually (Cmd+~)
```

### ✅ Claude Code Web IDE

**Pros:**

- All tools available
- Full file editing
- Best for focused work

**Workflow:**

```
1. Start: Read AGENTS.md via chat
2. Create/edit files directly
3. Use built-in terminal for tests
4. Commit from terminal
```

---

## 5-SKILL WORKFLOW IN CLAUDE

### Skill 1️⃣: /grill-me → Deep Planning

**Trigger:** "I need to implement [feature]"

```
Claude will ask ~10 questions:
- What's the user journey?
- How does it integrate with existing features?
- What's the database impact?
- What edge cases exist?
- What's the rollback plan?
```

**What to do:** Answer honestly, don't rush.

### Skill 2️⃣: /write-a-prd → Formalize

**Trigger:** "Create a PRD for the lesson plan feature"

```
Claude generates:
- Problem statement
- User stories (with acceptance criteria)
- Data model changes
- API endpoint list
- Testing checklist
```

**What to do:** Review, suggest tweaks, approve when ready.

### Skill 3️⃣: /prd-to-issues → Break Into Tasks

**Trigger:** "Break this PRD into vertical slice tasks"

```
Claude generates structured tasks:
1. Create DB schema + migration
2. Write integration tests for schema
3. Build API endpoints + test them
4. Create React hooks
5. Build UI components
6. Integrate into page
```

**What to do:** Use this to track progress (TodoWrite).

### Skill 4️⃣: /tdd → Write Tests First

**Trigger:** "Let's implement deleteSession with TDD"

```
Claude does:
1. Write failing test (RED)
2. Write minimal code to pass (GREEN)
3. Refactor for clarity (REFACTOR)
```

**Backend only:** Frontend uses manual testing + E2E.

### Skill 5️⃣: /improve-codebase → Keep Clean

**Trigger:** "Refactor this module using /improve-codebase"

```
Claude audits:
- Dead code
- Circular dependencies
- Component complexity
- Type safety
- Naming clarity
```

---

## MEMORY & CONTEXT IN CLAUDE

Claude has access to **persistent memory** at:

```
/home/black/.claude/projects/-home-black-graspd/memory/
```

### Memory Best Practices

**Update when:**

- ✅ You discover a stable pattern (e.g., "All session routes return { id, mode, grade }")
- ✅ You find a recurring bug (e.g., "Streaming stops on 404s")
- ✅ You set a convention (e.g., "Always use `useXxxQuery` for TQ hooks")

**Example memory entry:**

````markdown
# Session Routes Pattern

All /api/sessions/\* routes return typed responses with auth check:

```typescript
export async function handler(req: Request, res: Response) {
  const userId = req.user?.id;
  if (!userId) throw AppError.unauthorized();

  const session = await getSession(sessionId);
  if (!session) throw AppError.notFound(); // 404 response

  return res.json({ success: true, data: session });
}
```
````

Common gotcha: Check 404s don't break streaming.

```

---

## BEST PRACTICES IN CLAUDE

### 1. Always Read AGENTS.md First

```

"Before we start, please read:

- AGENTS.md (root rules)
- backend/AGENTS.md (if backend work)
- frontend/AGENTS.md (if frontend work)"

```

### 2. Use Plan Mode for Complex Work

```

"Please enter plan mode and design how we'll:

1. Add the new lesson_plans table
2. Create the API endpoints
3. Build the UI integration"

````

### 3. Commit Messages Include Co-Author

```bash
git commit -m "feat(tutoring): add voice HUD

- Add VoiceAmbientHud component
- Integrate STT/TTS services
- Add voice mode toggle to store

Co-Authored-By: Claude <noreply@anthropic.com>"
````

### 4. Test Before Committing

```bash
# Always run before commit
pnpm lint && pnpm format:check

# Backend
cd backend && pnpm typecheck

# Frontend
cd frontend && pnpm typecheck
```

### 5. Use Agents for Research

```
"Use the Explore agent to find all places where
we import from '@/features/session' in frontend code"
```

---

## COMMON WORKFLOWS

### New Feature (Backend)

```
1. Read AGENTS.md + backend/AGENTS.md
2. /grill-me for 10 min
3. /write-a-prd to formalize
4. /prd-to-issues to break into tasks
5. For each task:
   a. /tdd to write test first
   b. Write implementation
   c. Run tests: pnpm test
6. Before commit: pnpm lint
7. Create PR
```

### Bug Fix (Backend)

```
1. Reproduce the bug
2. Write test that fails with bug
3. Fix implementation
4. Verify test passes
5. Commit: "fix(session): ..."
6. Run full test suite: pnpm test
```

### New UI Component (Frontend)

```
1. Read AGENTS.md + frontend/AGENTS.md
2. Design component in code (split into ≤200 line pieces)
3. Use design tokens (NO hardcoded colors)
4. Test manually in dev server
5. Commit when done
```

### Large Refactor

```
1. Read AGENTS.md + relevant folder AGENTS.md
2. Enter plan mode: "Design how we'll refactor..."
3. Break into vertical slices (not horizontal layers)
4. Execute slice by slice
5. Run tests after each slice
6. Create PR with clear description
```

---

## TROUBLESHOOTING

### Issue: Claude Forgets Project Conventions

**Solution:** Remind it: "Please re-read AGENTS.md and then..."

### Issue: CLI Commands Don't Work in Claude Code

**Solution:** Use built-in terminal (Cmd+~) instead of chat

### Issue: Can't Find File

**Solution:** Use Explore agent: "Use Explore agent (quick mode) to find \*.test.ts files"

### Issue: Large File Needs Editing

**Solution:** Use Plan Mode to break into smaller edits

### Issue: Test Failures

**Solution:** Run locally first: `cd backend && pnpm test` then share output

---

## IDE-SPECIFIC TIPS

### AntiGravity

- Use file tree on left for navigation
- Drag files to split panes
- Cmd+P to jump to file
- Keep AGENTS.md open in a tab for reference

### VSCode

- Use Cmd+K for inline edits
- Keep Claude sidebar open
- Terminal pane for running commands
- Smaller context = ask more specific questions

### Claude Code Web

- All tools work best
- Terminal integrated
- Great for focused, deep work
- Best for /grill-me sessions

---

## Next Steps

1. ✅ **Now:** Read AGENTS.md (root)
2. ✅ **Then:** Read backend/AGENTS.md OR frontend/AGENTS.md
3. ✅ **Start work:** Ask Claude to use the 5-skill workflow
4. ✅ **First commit:** Include "Co-Authored-By: Claude"
5. ✅ **Iterate:** Update memory with patterns you discover

---

**Last updated:** 2026-03-17
**Claude models tested:** 4.6 Opus, 3.5 Sonnet, Haiku
