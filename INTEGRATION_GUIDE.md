# 📚 INTEGRATION GUIDE

# How to Use the Agent Configuration System

**For:** Claude, Gemini, and other agents
**Version:** 1.0
**Created:** 2026-03-17

---

## FILE HIERARCHY & PRECEDENCE

The configuration system uses a 3-tier hierarchy:

```
TIER 1: Root AGENTS.md (Universal Rules)
   ↓ overridden by ↓
TIER 2: Tool-Specific Files (CLAUDE.md or GEMINI.md)
   ↓ overridden by ↓
TIER 3: Folder-Level Files (backend/AGENTS.md or frontend/AGENTS.md)
```

### When to Read Which File

```
Scenario 1: First time using system
  1. Read: AGENTS.md (root) - understand universal rules

Scenario 2: Starting work with Claude
  1. Read: AGENTS.md (root)
  2. Read: CLAUDE.md (tool workflow)
  3. Read: backend/AGENTS.md OR frontend/AGENTS.md (target folder)

Scenario 3: Starting work with Gemini
  1. Read: AGENTS.md (root)
  2. Read: GEMINI.md (tool workflow)
  3. Read: backend/AGENTS.md OR frontend/AGENTS.md (target folder)

Scenario 4: Switching from Claude to Gemini
  1. Read: GEMINI.md (different tool, same AGENTS.md rules)
  2. Rules unchanged, only tool workflow differs

Scenario 5: Unsure which rules apply
  1. Check TIER 3 first (most specific)
  2. If not found, check TIER 2 (tool-specific)
  3. If not found, check TIER 1 (universal)
```

---

## QUICK START BY TOOL

### Using Claude (Any IDE)

```bash
# 1. Tell Claude to read files
"Please read:
 - AGENTS.md (root)
 - CLAUDE.md (your workflow)
 - backend/AGENTS.md (if backend work)
 - OR frontend/AGENTS.md (if frontend work)"

# 2. Ask for the 5-skill workflow
"Let's start with /grill-me to clarify this feature"

# 3. Use skills in order
/grill-me         ← 10 min questions
→ /write-a-prd    ← Formalize requirements
→ /prd-to-issues  ← Break into tasks
→ /tdd (backend)  ← Write tests first
→ Code            ← Implementation
→ Commit          ← With Co-Authored-By footer
```

### Using Gemini CLI (VSCode)

```bash
# 1. Start session and read files
$ gemini start

> Read:
> - AGENTS.md (root)
> - GEMINI.md (your workflow)
> - backend/AGENTS.md (if backend work)

# 2. Deep planning (no /grill-me, ask directly)
> Grill me with 10 questions about the lesson plan feature

# 3. Formalize & execute like Claude
> Create a PRD...
> Break into tickets...
> Write tests first...

# 4. Save discovered patterns
$ gemini memory add "Pattern name: ..."
```

---

## FILE DESCRIPTIONS

### AGENTS.md (ROOT)

**Size:** ~500 lines
**Read Time:** 15 min
**Contains:**

- Universal git workflow
- Code quality standards
- Testing strategy (PHASE 1-3)
- 5-skill workflow explanation
- Repository structure

**When to Read:**

- First time using system
- Confusion about commit standards
- Unclear testing requirements

---

### CLAUDE.md

**Size:** ~350 lines
**Read Time:** 10 min
**Contains:**

- Claude-specific tools (Agent, Plan Mode, etc)
- IDE comparisons (AntiGravity vs VSCode vs Web)
- How to use 5 skills with Claude
- Memory best practices
- Common workflows

**When to Read:**

- Using Claude Code, VSCode Claude extension, or AntiGravity
- Switching from Gemini to Claude
- Before starting complex feature with /grill-me

---

### GEMINI.md

**Size:** ~300 lines
**Read Time:** 10 min
**Contains:**

- Gemini CLI basics (commands, login)
- Differences from Claude (no /grill-me, manual memory)
- File handling in CLI
- Memory management
- Hybrid Claude+Gemini workflows

**When to Read:**

- Using Gemini CLI in VSCode
- Switching from Claude to Gemini
- Issues with Gemini workflow

---

### backend/AGENTS.md

**Size:** ~400 lines
**Read Time:** 15 min
**Contains:**

- Express + TypeScript patterns
- Feature module structure (controller → service → DB)
- Drizzle ORM examples
- AppError usage
- Testing strategy (what to test first)
- Database migration workflow

**When to Read:**

- Starting backend work
- Implementing new API route
- Adding database schema
- Writing integration tests

---

### frontend/AGENTS.md

**Size:** ~400 lines
**Read Time:** 15 min
**Contains:**

- React component patterns (≤200 lines rule)
- Design token usage (NO hardcoded colors)
- Zustand vs TanStack Query (when to use each)
- TanStack Router file-based routing
- Responsive design (mobile-first)
- Why skip component tests (focus on E2E)

**When to Read:**

- Starting frontend work
- Building new component
- State management questions
- Design system/Tailwind issues

---

### .agentsrc (METADATA)

**Size:** ~50 lines
**Contains:**

- Configuration metadata
- Tool/IDE specifications
- Testing framework info
- Version references

**When to Read:**

- Troubleshooting tool compatibility
- Setting up new IDE/agent

---

## COMMON QUESTIONS

### Q: I'm using Claude. Do I need to read GEMINI.md?

**A:** No, skip GEMINI.md. Read:

1. AGENTS.md (root)
2. CLAUDE.md
3. backend/AGENTS.md OR frontend/AGENTS.md

---

### Q: Which rules take priority if they conflict?

**A:** TIER 3 (folder) > TIER 2 (tool) > TIER 1 (root)

Example:

- AGENTS.md says "max 300 line files"
- frontend/AGENTS.md says "max 200 line components"
- **Use 200** (folder rule wins)

---

### Q: I have an unusual case not covered in the files

**A:** Check in this order:

1. Search TIER 3 (backend/ or frontend/)
2. Search TIER 2 (CLAUDE.md or GEMINI.md)
3. Search TIER 1 (AGENTS.md)
4. Ask agent: "Based on AGENTS.md patterns, should we...?"

---

### Q: Can I modify these files?

**A:** Yes, but carefully:

- ✅ Add specific patterns you discover
- ✅ Update examples with real code
- ✅ Add new sections if patterns emerge
- ❌ DON'T remove rules that are working
- ❌ DON'T contradict between tiers

After changes, commit: `chore(config): update AGENTS.md with [pattern]`

---

## IMPLEMENTATION CHECKLIST

When starting work:

- [ ] Read AGENTS.md (root)
- [ ] Read tool-specific (CLAUDE.md or GEMINI.md)
- [ ] Read folder-specific (backend/ or frontend/)
- [ ] For complex features: Use /grill-me or deep planning
- [ ] For PRDs: Use /write-a-prd
- [ ] For tasks: Use /prd-to-issues
- [ ] For backend: Write tests first (/tdd)
- [ ] Before commit: `pnpm lint && pnpm format:check`
- [ ] In commit message: Add "Co-Authored-By: [Model]"

---

## AGENT WORKFLOW CHECKLIST

### 1️⃣ Planning Phase

```
☐ Read relevant AGENTS.md files
☐ Ask clarifying questions (/grill-me or equivalent)
☐ Write PRD or design doc (/write-a-prd)
☐ Break into tasks (/prd-to-issues)
☐ Get approval before coding
```

### 2️⃣ Implementation Phase

```
☐ For backend: Write test first (/tdd)
☐ For frontend: Code directly (no unit tests)
☐ Follow folder structure from AGENTS.md
☐ Use design patterns from AGENTS.md
☐ Use design tokens (frontend only)
☐ Extract reusable code early
```

### 3️⃣ Quality Phase

```
☐ Run linting: pnpm lint && pnpm format:check
☐ Run type check: pnpm typecheck
☐ Run tests (backend): pnpm test
☐ Manual testing (frontend): npm run dev
☐ Review code against AGENTS.md rules
```

### 4️⃣ Commit Phase

```
☐ Use proper commit format (feat/fix/refactor)
☐ Include scope: feat(tutoring):
☐ Add Co-Authored-By footer
☐ Push to dev branch
☐ Create PR with description
```

---

## FOR TEAMS

If multiple agents (Claude + Gemini) work on same repo:

### Shared Rules

- All read AGENTS.md (root)
- All read CLAUDE.md and GEMINI.md (understand both tools)
- All read folder-specific files

### Handoff Process

When switching who works on a module:

```bash
# Outgoing agent updates memory
$ gemini memory add "Session service patterns:
  - Always check ownership before delete
  - Grade comes from profile, never request
  - Use AppError.notFound() not new Error()"

# Incoming agent loads context
> Read AGENTS.md, backend/AGENTS.md
> Remember patterns from previous work

# Seamless continuation
```

---

## TROUBLESHOOTING

### Issue: "Agent doesn't know project patterns"

**Solution:**

1. Agent needs to read all 3-tier files
2. Try: "Read AGENTS.md, then backend/AGENTS.md"
3. If still confused: "List the 5 rules from backend/AGENTS.md"

### Issue: "Different agents give different code style"

**Solution:**

1. Check tool-specific file (CLAUDE.md vs GEMINI.md)
2. Differences should be minimal (just workflow, not code style)
3. If still inconsistent: Tool files may need updating

### Issue: "Don't know what to test"

**Solution:**

1. Read backend/AGENTS.md "Testing Strategy" section
2. Look at PHASE 1 test list (which routes to test first)
3. Try: "What tests should I write for POST /api/sessions/start?"

### Issue: "Component is growing too large"

**Solution:**

1. Read frontend/AGENTS.md "Component Patterns"
2. Split once component hits 200 lines
3. Extract logic to hooks

---

## VERSION & UPDATES

**Current Version:** 1.0
**Last Updated:** 2026-03-17
**Tested With:** Claude Opus 4.6, Gemini 2.0 Flash

### Change Log

- **v1.0 (2026-03-17):** Initial 7-file system
  - AGENTS.md (root)
  - CLAUDE.md + GEMINI.md (tool-specific)
  - backend/AGENTS.md + frontend/AGENTS.md (folder-specific)
  - INTEGRATION_GUIDE.md + .agentsrc (this file + metadata)

---

## NEXT STEPS

1. ✅ Read AGENTS.md (start here)
2. ✅ Read tool-specific (CLAUDE.md or GEMINI.md)
3. ✅ Read folder-specific (backend/ or frontend/)
4. ✅ Start work using 5-skill workflow
5. ✅ Update memory/files as patterns emerge

---

**Questions?** Search the relevant AGENTS.md files or ask the agent: "Based on AGENTS.md, should we..."
