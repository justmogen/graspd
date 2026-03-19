# 🔷 GEMINI WORKFLOW GUIDE

# For Gemini CLI in VSCode

**Applies To:** Gemini (VSCode CLI)
**Models:** Gemini 2.0 Flash, Gemini 1.5 Pro
**Companion:** Read AGENTS.md first, then this file

---

## QUICK START (30 SECONDS)

1. **Start:** `gemini start` → "Read AGENTS.md"
2. **Complex feature?** Ask for `/grill-me` equivalent (detailed planning)
3. **Implementation?** Gemini will use TDD for backend tests
4. **Before push:** Run linting checks
5. **Commit:** Use same conventions as Claude

---

## GEMINI CLI BASICS

### Installation (First Time)

```bash
npm install -g @google/generative-ai-cli

# Login
gemini auth

# Start session
gemini start

# Or in project directory
cd /home/black/graspd
gemini start
```

### Key Commands

```bash
gemini start                    # New conversation
gemini context                  # Show loaded context
gemini memory show              # Show persistent memory
gemini memory add "Pattern..."  # Save pattern
gemini skills list              # Show available skills
```

---

## DIFFERENCES FROM CLAUDE

| Feature             | Claude                        | Gemini                         |
| ------------------- | ----------------------------- | ------------------------------ |
| **Entry point**     | Claude Code IDE or VSCode ext | CLI (gemini start)             |
| **File editing**    | Direct in IDE                 | Uses text editor commands      |
| **Terminal**        | Built-in                      | Requires manual terminal       |
| **Context loading** | Auto reads CLAUDE.md          | Must specify: "Read AGENTS.md" |
| **Memory**          | Persistent auto-save          | Manual: `gemini memory add`    |
| **Skills**          | `/grill-me`, `/write-a-prd`   | Different names, same concepts |
| **Speed**           | Slower but more thorough      | Faster, more direct            |

---

## GEMINI WORKFLOW

### Starting a Conversation

```bash
$ gemini start
> Read AGENTS.md and backend/AGENTS.md.
  We're implementing a new RAG feature for lesson plans.

Gemini> I've read the guidelines. Let me ask clarifying questions...
(equivalent to /grill-me in Claude)
```

### Deep Planning (Gemini Equivalent)

Since Gemini CLI doesn't have `/grill-me` skill named explicitly, ask directly:

```bash
> Before we implement, can you grill me with 10 questions about:
> 1. How lesson plans integrate with sessions
> 2. What data needs to be stored
> 3. How the frontend should display this

Gemini> Here are my questions...
```

### Formalize Requirements (PRD)

```bash
> Create a PRD document for saving/editing lesson plans
> Include:
> - Problem statement
> - User stories with acceptance criteria
> - Database schema changes
> - API endpoints needed
> - Testing checklist

Gemini> # PRD: Lesson Plan Management
> ## Problem Statement
> ...
```

### Break Into Tasks (Vertical Slices)

```bash
> Now break this PRD into small vertical slice tasks
> Each task should touch DB → API → Frontend
> Number them in execution order

Gemini> 1. Create lesson_plans table schema
> 2. Write integration tests for schema
> 3. Build POST /api/lesson-plans endpoint
> 4. Test API with Supertest
> 5. Create useCreateLessonPlan hook
> 6. Build PlanDialog component
> 7. Integrate into dashboard
```

### TDD Workflow

```bash
> Let's implement deleteSession with TDD.
> Step 1: Write a failing Vitest, Supertest test
> Step 2: Write minimal code to pass
> Step 3: Refactor

Gemini>
# Step 1: Failing Test (RED)
```

import { describe, it, expect } from 'vitest'
import request from 'supertest'

it('should delete session owned by user', async () => {
const res = await request(app)
.delete('/api/sessions/123')
...

```

---

## GEMINI CLI FEATURES

### Context Auto-Loading

Gemini CLI reads these files automatically:

```

✅ AGENTS.md (root rules)
✅ .agentsrc (metadata)
✅ Any file in .context/ folder

````

To load backend-specific rules:

```bash
> Also load backend/AGENTS.md for context
````

### Memory Management

Unlike Claude (auto-saves), Gemini requires manual memory:

```bash
# Save a pattern you discover
$ gemini memory add "Session Routes Pattern

All /api/sessions/* routes (except GET list)
require userId ownership check:
- DELETE /api/sessions/:id
- PATCH /api/sessions/:id
- GET /api/sessions/:id/messages

Verify via AppError.forbidden() if not owner."

# View all memory
$ gemini memory show

# Clear memory
$ gemini memory clear
```

---

## WORKING WITH FILES

### Reading Files

```bash
> Read frontend/src/features/tutoring/store/tutoring-store.ts
> and tell me how it manages session state
```

### Editing Files

Gemini can generate code, but you'll need to manually apply it or ask it to use shell commands:

```bash
> Generate the updated session.service.ts with the new
> deleteSession function, and I'll paste it into the file

# Or let Gemini use shell to edit:
> Use bash to add this import to backend/src/index.ts
```

### Running Commands

```bash
> Run: cd backend && pnpm test

Gemini> (runs command via terminal)
```

---

## GIT WORKFLOW IN GEMINI

### Before Committing

```bash
> Run linting on all files before we commit
> pnpm lint && pnpm format:check

# Gemini runs these commands
```

### Creating Commits

```bash
> Create a git commit with this message:
> "feat(lesson-plan): add calendar UI
>
> - Add weekly/monthly calendar views
> - Implement drag-and-drop scheduling
> - Add time slot selection
>
> Co-Authored-By: Gemini <noreply@google.com>"

Gemini> (generates git command)
```

---

## BEST PRACTICES IN GEMINI

### 1. Load Context Early

```bash
$ gemini start

> Please load context:
> - Read AGENTS.md (root rules)
> - Read backend/AGENTS.md (for this work)
> - Focus on the testing strategy section
```

### 2. Be Explicit About Tasks

```bash
> I want to implement /api/sessions/start endpoint.
> Please:
> 1. Ask me clarifying questions (grill me)
> 2. Design the data flow
> 3. Write tests first (TDD)
> 4. Implement the function
> 5. Show me the final code
```

### 3. Save Patterns to Memory

```bash
# After discovering a pattern
$ gemini memory add "Always use AppError.notFound()
  factory instead of new AppError(404, ...)"

# Gemini will reference this in future sessions
```

### 4. Use Shell Commands Liberally

```bash
> cd frontend && pnpm lint:fix
> cd backend && pnpm typecheck
> git status
```

### 5. Commit Often, Push Rarely

```bash
> Create commits for each vertical slice
> Don't push yet - we'll review before pushing to dev
```

---

## COMMON WORKFLOWS

### New Feature

```bash
$ gemini start

> Read AGENTS.md and backend/AGENTS.md

# Planning phase
> Grill me with 10 questions about the lesson plan feature

> Now create a detailed PRD with:
> - Problem statement
> - User stories
> - Database schema
> - API routes needed
> - Acceptance criteria

# Task breakdown
> Break this PRD into vertical slice tasks,
> each touching all layers (DB → API → Frontend)

# Implementation
> For the first task, let's write tests first:
> 1. Failing Vitest + Supertest
> 2. Minimal implementation
> 3. Refactored code

> Great! Now move to task 2...
```

### Bug Fix

```bash
$ gemini start

> There's a bug in session deletion.
> First, write a test that reproduces the bug.
> Then fix the implementation so the test passes.

# Gemini writes test → you verify it fails →
# Gemini writes fix → you verify it passes
```

### Refactoring

```bash
$ gemini start

> Read AGENTS.md and /improve-codebase section

> This module is 450 lines and hard to understand.
> Help me break it into smaller, clearer pieces while:
> - Keeping the API the same (backward compatible)
> - Improving type safety
> - Adding clear boundaries between concerns

> Good! Now let's test the refactored code...
```

---

## GEMINI + CLAUDE HYBRID

If you're using both Claude Code and Gemini CLI:

### Division of Labor

```
Claude Code (AntiGravity): ✅ Full IDE, great for UI work
Gemini CLI (VSCode):       ✅ Terminal-friendly, batch processing

# Example
- Use Claude Code to design and test React components
- Use Gemini CLI to implement backend API routes + tests
- Use Claude Code to integrate frontend with API
```

### Sharing Memory

Both Claude and Gemini read AGENTS.md + backend/AGENTS.md:

```bash
# Gemini saves a pattern discovered while implementing
$ gemini memory add "Session deletion requires checking
  user ownership first, else AppError.forbidden()"

# Later, Claude reads AGENTS.md which references this
```

---

## TROUBLESHOOTING

### Issue: Gemini CLI Not Responding

```bash
# Kill and restart
$ Ctrl+C
$ gemini start
```

### Issue: "File not found" errors

Gemini works in temp directories. Specify absolute paths:

```bash
> Read /home/black/graspd/backend/src/features/session/session.service.ts
```

### Issue: Changes Don't Apply

Gemini generates code but doesn't auto-edit. Options:

1. **Copy-paste** the code into your editor
2. **Ask Gemini to use bash** to edit files directly
3. **Switch to Claude Code** for interactive editing

### Issue: Tests Passing Locally but Failing for Gemini

```bash
> Run these exact commands and show me the output:
> cd backend && pnpm test
> cd backend && pnpm lint
```

---

## IDE-SPECIFIC TIPS

### VSCode + Gemini CLI

- Keep Gemini terminal open in VSCode terminal pane
- Copy-paste file contents into chat when needed
- Use VSCode file explorer to navigate
- Open files directly in VSCode for editing, tell Gemini the path

### Good Practices

```
✅ Save frequently (Cmd+S after each edit)
✅ Run tests after changes
✅ Commit after each vertical slice
✅ Update memory with discovered patterns
✅ Read AGENTS.md references often
```

---

## TRANSITIONING FROM CLAUDE TO GEMINI

If you've been using Claude Code:

```bash
# 1. Open Gemini CLI
$ cd /home/black/graspd && gemini start

# 2. Load same context
> Read AGENTS.md, backend/AGENTS.md (same as Claude)

# 3. Reference Claude's memory
> From previous work with Claude, we discovered:
> [paste any patterns you saved]

# 4. Continue work
> Next, we need to implement...
```

---

## NEXT STEPS

1. ✅ **Now:** Read AGENTS.md (root)
2. ✅ **Then:** Read this file again for specific Gemini tips
3. ✅ **Start:** `gemini start` and read structure files
4. ✅ **First commit:** Include "Co-Authored-By: Gemini"
5. ✅ **Save patterns:** Use `gemini memory add` often

---

**Last updated:** 2026-03-17
**Tested with:** Gemini 2.0 Flash, 1.5 Pro
