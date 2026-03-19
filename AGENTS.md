# 🤖 GRASPD AGENT CONFIGURATION

# Universal Rules for All AI Agents

**Version:** 2.0
**Last Updated:** 2026-03-17
**Applies To:** Claude (Claude Code, VSCode, AntiGravity) + Gemini CLI (VSCode)
**Scope:** All frontend and backend development

---

## 📋 TABLE OF CONTENTS

1. [Project Context](#project-context)
2. [Repository Structure](#repository-structure)
3. [Git & Commit Workflow](#git--commit-workflow)
4. [Code Quality Standards](#code-quality-standards)
5. [Testing Strategy](#testing-strategy)
6. [Agent Workflow (5 Skills)](#agent-workflow-5-skills)
7. [File Structure Rules](#file-structure-rules)
8. [Don't Do](#dont-do)

---

## PROJECT CONTEXT

**Graspd:** AI-powered EdTech SaaS for Kenyan CBC curriculum (Grades 4-10)

### Core Philosophy

- **Anti-Cramming:** AI uses Socratic method, never gives direct answers
- **Hyper-Local:** Examples use Kenyan context (matatu, M-Pesa, Lake Victoria)
- **Clean Room Legal:** Only public domain KICD curriculum, NO copyrighted textbooks

### Key Features

- Tutoring (RAG-powered chat with streaming)
- Session management (history, configuration)
- Lesson planning (calendar UI)
- Voice features (STT/TTS)
- Profile management
- Admin upload dashboard

---

## REPOSITORY STRUCTURE

```
/home/black/graspd/                    ← Monorepo root
├── AGENTS.md                          ← THIS FILE (universal rules)
├── CLAUDE.md                          ← Claude-specific workflow
├── GEMINI.md                          ← Gemini-specific workflow
├── INTEGRATION_GUIDE.md               ← How to use this system
├── .agentsrc                          ← Config metadata
│
├── backend/                           ← Express + TypeScript
│   ├── AGENTS.md                      ← Backend-specific (overrides root)
│   ├── src/
│   │   ├── features/                  ← Feature modules (one feature per folder)
│   │   │   ├── session/               ← Sessions (main feature)
│   │   │   ├── conversation/          ← Chat messages
│   │   │   ├── rag/                   ← RAG + embeddings
│   │   │   ├── lesson-plan/           ← Lesson planning
│   │   │   ├── voice/                 ← STT/TTS services
│   │   │   ├── student/               ← Profile management
│   │   │   └── admin/                 ← Admin features
│   │   ├── db/                        ← Drizzle schemas
│   │   ├── lib/                       ← Utilities (AppError, strip-markdown-for-tts)
│   │   ├── middleware/                ← Express middleware
│   │   ├── types/                     ← Shared types
│   │   └── index.ts                   ← Server entry point
│   ├── tests/                         ← Test files (PHASE 1: only integration tests)
│   │   ├── fixtures/                  ← Test data
│   │   └── setup.ts                   ← Vitest config
│   └── package.json
│
└── frontend/                          ← React + Vite
    ├── AGENTS.md                      ← Frontend-specific (overrides root)
    ├── src/
    │   ├── features/                  ← Feature modules
    │   │   ├── tutoring/              ← Main tutoring interface
    │   │   ├── dashboard/             ← Dashboard
    │   │   ├── auth/                  ← Authentication
    │   │   ├── lessonPlan/            ← Lesson planning
    │   │   ├── profile/               ← Profile editor
    │   │   ├── settings/              ← User settings
    │   │   └── ...other features
    │   ├── components/ui/             ← Reusable UI components
    │   ├── lib/                       ← Utilities (api-client, session-api, etc)
    │   ├── routes/                    ← TanStack Router route files
    │   ├── stores/                    ← Zustand stores
    │   ├── styles/                    ← Global CSS (Tailwind overrides)
    │   └── main.tsx
    ├── tests/                         ← Test files (PHASE 2: E2E only)
    └── package.json
```

---

## GIT & COMMIT WORKFLOW

### Before Starting Work

```bash
# 1. Always pull first (unless in active feature)
git pull origin dev

# 2. Create feature branch if needed (already on dev most of the time)
git checkout -b feat/description

# 3. Stage changes (EXCLUDE backend/.env always!)
git add .
git reset HEAD backend/.env
```

### Commit Standards

**Format:** `<type>(<scope>): <description>`

```
feat(tutoring):    Add voice ambient HUD
fix(session):      Fix session deletion race condition
refactor(rag):     Clean up embedding logic
test(session):     Add integration tests for startSession
docs(backend):     Update README
chore(deps):       Bump Express to v4.20
```

**Rules:**

- ✅ Use imperative mood: "Add", "Fix", "Update" (not "Added", "Fixed")
- ✅ Keep first line under 70 characters
- ✅ Reference issue/PR if applicable: `fix(session): ... (#42)`
- ✅ Include Co-Authored-By footer (for agent-assisted work):
  ```
  Co-Authored-By: Claude <noreply@anthropic.com>
  ```
- ❌ NEVER commit `backend/.env` (contains real API keys)
- ❌ NEVER commit to `main` directly

### Linting Before Commit

```bash
# All staged files must pass
pnpm lint
pnpm format:check

# Backend type check
cd backend && pnpm typecheck

# Frontend type check
cd frontend && pnpm typecheck
```

**If linting fails:** Agent fixes it, re-stages, and commits again (no force).

---

## CODE QUALITY STANDARDS

### TypeScript

- ✅ Strict mode always (`"strict": true`)
- ✅ No `any` types (except unavoidable third-party)
- ✅ Discriminated unions for state
- ✅ Generics for reusable utilities

### Backend (Express + Drizzle)

- ✅ All routes return typed responses
- ✅ Use `AppError` class for errors (not generic Error)
- ✅ Services handle business logic, controllers handle HTTP
- ✅ Drizzle ORM for all DB queries (no raw SQL)
- ✅ Middleware for auth, logging, error handling

### Frontend (React + Zustand + TQ)

- ✅ Components ≤ 200 lines (split into sub-components)
- ✅ Use design tokens (NOT raw Tailwind: `text-primary` not `text-indigo-600`)
- ✅ Zustand stores for UI state, TanStack Query for server state
- ✅ Hooks for reusable logic
- ✅ Responsive mobile-first (`sm:`, `md:`, `lg:`)

### Design System Enforcement (Frontend)

- ✅ Use only these color tokens: `primary`, `error`, `success`, `info`, `muted`, `faint`, `foreground`, `background`, `surface`, `raised`, `border`
- ✅ Border radius: 8px (default), 12px (cards), 20px (buttons), 32px (large)
- ✅ Never hardcode hex values in className
- ✅ Refer to `frontend/AGENTS.md` for token rules

---

## TESTING STRATEGY

### PHASE 1 (NOW): Backend Integration Tests Only

**What to test:** API routes and critical services

```bash
# Test path structure
backend/tests/
├── fixtures/              ← Reusable test data
│   └── sessions.ts
├── integration/
│   ├── session.test.ts    ← Test sessions routes
│   ├── rag.test.ts        ← Test RAG endpoints
│   └── conversation.test.ts
└── setup.ts               ← Vitest + DB fixtures
```

**Key tests to write first:**

- ✅ `POST /api/sessions/start` (create session)
- ✅ `GET /api/sessions` (list sessions)
- ✅ `POST /api/chat` (send message, verify streaming)
- ✅ `DELETE /api/sessions/:id` (delete + cascade)
- ✅ RAG embedding + retrieval
- ✅ Session ownership (auth guards)

**Tool:** Vitest + Supertest

```typescript
// Example test structure
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/index';

describe('POST /api/sessions/start', () => {
  it('should create a new session', async () => {
    const res = await request(app)
      .post('/api/sessions/start')
      .set('Authorization', `Bearer ${testToken}`)
      .send({ mode: 'deep_dive', subject: 'mathematics' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id');
  });
});
```

### PHASE 2 (Next Sprint): Add Regression Tests

Write tests only for bugs found in production/staging.

### PHASE 3 (Later): Frontend E2E

Playwright tests for critical user journeys (auth flow, tutoring, profile).

---

## AGENT WORKFLOW (5 SKILLS)

All agents (Claude, Gemini) follow this 5-step workflow:

### 1️⃣ `/grill-me` — Deep Planning

**When:** Starting a new feature or complex bug fix
**Duration:** 5-10 min conversation
**Goal:** Align on requirements, edge cases, data model

```
Agent asks:
- "What's the user journey?"
- "What are success/failure cases?"
- "How does this integrate with existing features?"
- "What's the database impact?"
- "What could go wrong?"
```

### 2️⃣ `/write-a-prd` — Formalize Requirements

**When:** After /grill-me or for complex tasks
**Output:** PRD document with acceptance criteria
**Format:**

```markdown
## Problem Statement

- What problem are we solving?

## User Stories

- As a [user], I want [action] so that [benefit]

## Acceptance Criteria

- [ ] Criterion 1
- [ ] Criterion 2

## Data Model / API Changes

- Which tables change?
- Which endpoints are affected?

## Testing Checklist

- [ ] Test case 1
- [ ] Test case 2
```

### 3️⃣ `/prd-to-issues` — Break Into Tasks

**When:** After writing PRD
**Output:** Ordered list of executable tasks using **vertical slices**
**Vertical Slice Principle:** Each task cuts through all layers (DB → API → UI)

```
Example vertical slice breakdown for "Add lesson plan feature":
1. ✅ Create lesson_plans table (DB schema)
2. ✅ Create POST /api/lesson-plans endpoint (API)
3. ✅ Create useCreateLessonPlan hook (Frontend)
4. ✅ Build PlanDialog component (UI)
5. ✅ Integrate into dashboard (Full feature)
6. ✅ Add integration tests (Validation)
```

### 4️⃣ `/tdd` — Write Tests First

**When:** Implementing critical backend features
**Process:** Red → Green → Refactor

```typescript
// STEP 1: Write test (RED - fails)
it('should validate session ownership', async () => {
  const res = await request(app)
    .delete('/api/sessions/wrong-user-session')
    .set('Authorization', `Bearer ${myToken}`);

  expect(res.status).toBe(403);
});

// STEP 2: Write minimal code to pass (GREEN)
export async function deleteSession(userId, sessionId) {
  const session = await db.query.sessions.findFirst({
    where: (t) => eq(t.id, sessionId),
  });

  if (session.userId !== userId) throw AppError.forbidden();
  await db.delete(sessions).where(eq(sessions.id, sessionId));
}

// STEP 3: Refactor for clarity (REFACTOR)
// Move logic to service, add caching, etc
```

### 5️⃣ `/improve-codebase` — Keep Architecture Clean

**When:** Before major features or quarterly
**Goal:** Reduce coupling, clarify boundaries, make agent-friendly
**Checklist:**

- [ ] Remove dead code / unused exports
- [ ] Split large files (components > 200 lines, services > 300 lines)
- [ ] Extract utilities for repeated patterns
- [ ] Clarify module dependencies (no circular)
- [ ] Update types (remove `any`)

---

## FILE STRUCTURE RULES

### Backend Features

```
backend/src/features/session/
├── session.controller.ts    ← HTTP handlers (routes → service → response)
├── session.service.ts       ← Business logic (DB operations)
├── session.routes.ts        ← Express route definitions
├── session.schema.ts        ← TypeScript types (request/response)
└── session.test.ts          ← Integration tests
```

**Rule:** Controller calls service, service calls DB.

### Frontend Features

```
frontend/src/features/tutoring/
├── index.tsx                ← Main page component (≤ 200 lines)
├── components/
│   ├── chat-panel.tsx       ← Subcomponent (≤ 200 lines)
│   ├── subject-sidebar.tsx  ← Subcomponent
│   └── message-actions.tsx  ← Subcomponent
├── hooks/
│   ├── use-sessions.ts      ← TanStack Query hook
│   └── use-tts-playback.ts  ← Custom logic hook
├── store/
│   └── tutoring-store.ts    ← Zustand state
└── types.ts                 ← TypeScript types
```

**Rule:** Keep components small, extract hooks for logic.

---

## DON'T DO

### Commits

- ❌ Force push (`git push --force`)
- ❌ Commit `.env` files
- ❌ Commit to `main` directly
- ❌ Merge without passing linting/tests
- ❌ Rebase interactively (use sequential commits instead)

### Code

- ❌ Hardcode hex colors (use design tokens)
- ❌ Use `any` type
- ❌ Create components > 200 lines without splitting
- ❌ Write raw SQL (use Drizzle)
- ❌ Import from sibling features (import from `lib` instead)

### API Design

- ❌ Inconsistent error formats (use `AppError`)
- ❌ Mix async/sync in services
- ❌ Return untyped responses

---

## READING ORDER

1. **First time setup:** Read this file (AGENTS.md) end-to-end
2. **Before starting work:** Read tool-specific file:
   - Claude user → Read `CLAUDE.md`
   - Gemini user → Read `GEMINI.md`
3. **Starting backend work:** Read `backend/AGENTS.md`
4. **Starting frontend work:** Read `frontend/AGENTS.md`
5. **Using across teams:** Read `INTEGRATION_GUIDE.md`

---

## Troubleshooting

**Q: Agent doesn't know project patterns**
A: Agent should read this file first. Remind it: "Read AGENTS.md and [backend|frontend]/AGENTS.md before starting."

**Q: Different tools give different code style**
A: Tool-specific files (CLAUDE.md, GEMINI.md) override root rules. If still inconsistent, update those files.

**Q: Tests are slowing us down**
A: Only write tests for PHASE 1 items (backend integration). Skip component tests.

**Q: How do I switch from Claude to Gemini?**
A: Both read the same AGENTS.md. Switch to GEMINI.md for tool-specific workflow.

---

**Last updated:** 2026-03-17
**Next review:** After first 5 commits with this system
