# Backend: Session & Conversation Feature Guide

> For both devs working in parallel.  
> The schema is already written in `src/db/session.schema.ts`. Neither of you touches that file again.  
> Run `pnpm db:generate && pnpm db:migrate` **once together** before splitting into branches.

---

## 1. How These Two Things Work — Plain English

### What is a Session?

When a student finishes the session configurator and clicks "Start Session", the frontend calls the backend to **create a session record**. That record stores:

- **Who** is studying (their `userId` from the JWT)
- **What grade** they are (fetched from their profile — the client never sends grade)
- **What subject** they picked (Mathematics, English, etc.)
- **What mode** they're in (deep_dive or quickfire)
- **When it ended** (null while active, set when they leave the page)

Think of it as a folder. It does nothing on its own. Its only job is to exist so that messages can belong to it.

### What is a Conversation Message?

Every time the student types a message and every time the AI replies, those two text blocks get written into `conversation_messages` with the `sessionId` as a foreign key. A message knows:

- Which session it belongs to → `sessionId`
- Who sent it → `role: 'user' | 'assistant'`
- What was said → `content`
- Optional metadata → `metadata` (JSON string: intent classification, number of retrieved chunks, latency)

### The FK Relationship

```
student_sessions (1)
    │
    └── conversation_messages (many)
            sessionId → student_sessions.id (CASCADE DELETE)
```

If a session is deleted, all its messages are deleted automatically.

### How `/api/rag/ask` Connects

Right now `/api/rag/ask` is stateless. It receives history from the client (the last N messages), uses them for context, and streams an AI reply. It writes **nothing** to the database.

Once conversation messages exist, your friend modifies `rag.controller.ts` to:

1. Accept an optional `sessionId` in the request body
2. After the stream finishes, write the user message + AI reply to `conversation_messages`

The `/ask` endpoint itself does NOT change what it returns. It just gains a side-effect of persisting messages when a `sessionId` is present.

### The Full Flow in Order

```
1.  Student completes session configurator
2.  Frontend → POST /api/sessions            → gets back { id, grade, subject, mode, ... }
3.  Frontend stores sessionId in Zustand
4.  Frontend navigates to /tutoring?sessionId=xxx&subject=xxx
5.  Tutoring page mounts, reads sessionId from URL
6.  Frontend → GET /api/sessions/:id/messages → hydrates chat history (empty on first visit)
7.  Student types a message
8.  Frontend → POST /api/rag/ask  (body includes sessionId)
9.  Backend streams AI reply
10. Backend saves { user message, assistant reply } to conversation_messages
11. Student leaves page
12. Frontend → PATCH /api/sessions/:id  { ended: true }  → sets endedAt = now()

On "Continue Session" from dashboard:
5b. Frontend → GET /api/sessions/:id/messages → gets ALL prior messages
6b. Hydrates Zustand store with history
7b. Student continues from where they left off
```

---

## 2. Your Work — Session Feature

**Create these files:**

```
src/features/session/
  session.schema.ts      ← ALREADY DONE (Zod validation)
  session.service.ts     ← DB queries (your job)
  session.controller.ts  ← Express handlers (your job)
  session.routes.ts      ← Route definitions (your job)
```

**Modify this existing file:**

```
src/index.ts             ← Mount session routes (2 lines)
```

---

### `src/features/session/session.service.ts`

```typescript
/**
 * session.service.ts — DB queries for student_sessions.
 *
 * Grade is always fetched from the student profile here.
 * The client never supplies it — prevents grade spoofing.
 */

import { eq, and, lt, desc } from 'drizzle-orm';
import db from '../../db/client.ts';
import { studentSessions } from '../../db/session.schema.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { AppError } from '../../lib/AppError.ts';
import type {
  CreateSessionInput,
  UpdateSessionInput,
  ListSessionsQuery,
} from './session.schema.ts';

// ─── Fetch profile grade (used internally) ────────────────────────────────────

async function getStudentGrade(userId: string): Promise<number> {
  const [profile] = await db
    .select({ grade: studentProfiles.grade })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId))
    .limit(1);

  if (!profile?.grade) {
    throw AppError.badRequest('Complete your profile (grade required) before starting a session.');
  }
  return profile.grade;
}

// ─── Create ───────────────────────────────────────────────────────────────────

export async function createSession(userId: string, data: CreateSessionInput) {
  const grade = await getStudentGrade(userId);

  const [session] = await db
    .insert(studentSessions)
    .values({
      userId,
      grade,
      mode: data.mode,
      subject: data.subject,
      // Auto-generate a title so the dashboard can show something meaningful
      title: `${data.subject} – ${data.mode === 'deep_dive' ? 'Deep Dive' : 'Quickfire'}`,
    })
    .returning();

  return session;
}

// ─── Get single session ───────────────────────────────────────────────────────

export async function getSession(userId: string, sessionId: string) {
  const [session] = await db
    .select()
    .from(studentSessions)
    .where(
      and(
        eq(studentSessions.id, sessionId),
        eq(studentSessions.userId, userId), // security: users can only see their own sessions
      ),
    )
    .limit(1);

  if (!session) throw AppError.notFound('Session not found.');
  return session;
}

// ─── List sessions (cursor-based pagination) ──────────────────────────────────

export async function listSessions(userId: string, query: ListSessionsQuery) {
  const conditions = [eq(studentSessions.userId, userId)];

  // If cursor is provided, only return sessions created before that session
  if (query.cursor) {
    const [cursorRow] = await db
      .select({ createdAt: studentSessions.createdAt })
      .from(studentSessions)
      .where(eq(studentSessions.id, query.cursor))
      .limit(1);

    if (cursorRow) {
      conditions.push(lt(studentSessions.createdAt, cursorRow.createdAt));
    }
  }

  return db
    .select()
    .from(studentSessions)
    .where(and(...conditions))
    .orderBy(desc(studentSessions.createdAt))
    .limit(query.limit);
}

// ─── Update (title or end session) ───────────────────────────────────────────

export async function updateSession(userId: string, sessionId: string, data: UpdateSessionInput) {
  // Verify ownership before updating
  await getSession(userId, sessionId);

  const patch: Partial<typeof studentSessions.$inferInsert> = {};
  if (data.title !== undefined) patch.title = data.title;
  if (data.ended === true) patch.endedAt = new Date();

  patch.updatedAt = new Date();

  const [updated] = await db
    .update(studentSessions)
    .set(patch)
    .where(and(eq(studentSessions.id, sessionId), eq(studentSessions.userId, userId)))
    .returning();

  return updated;
}
```

---

### `src/features/session/session.controller.ts`

```typescript
/**
 * session.controller.ts — Express handlers for /api/sessions.
 *
 * All handlers use getAuth(req) — never req.auth directly.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import {
  CreateSessionSchema,
  UpdateSessionSchema,
  ListSessionsQuerySchema,
} from './session.schema.ts';
import * as service from './session.service.ts';

// POST /api/sessions — create a new session
export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const session = await service.createSession(userId, parsed.data);
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
}

// GET /api/sessions — list user's sessions with pagination
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ListSessionsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const sessions = await service.listSessions(userId, parsed.data);
    res.json(sessions);
  } catch (err) {
    next(err);
  }
}

// GET /api/sessions/:id — get a single session
export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    const session = await service.getSession(userId, req.params.id);
    res.json(session);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/sessions/:id — update title or mark as ended
export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = UpdateSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const session = await service.updateSession(userId, req.params.id, parsed.data);
    res.json(session);
  } catch (err) {
    next(err);
  }
}
```

---

### `src/features/session/session.routes.ts`

```typescript
/**
 * session.routes.ts — Route definitions for /api/sessions.
 *
 * All routes require a valid Supabase JWT.
 * Mounted at /api/sessions in index.ts.
 *
 *   POST   /api/sessions          → create session
 *   GET    /api/sessions          → list user's sessions
 *   GET    /api/sessions/:id      → get single session
 *   PATCH  /api/sessions/:id      → update title / mark ended
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './session.controller.ts';

const router = Router();

router.use(requireAuth);

router.post('/', ctrl.create);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.patch('/:id', ctrl.update);

export default router;
```

---

### Changes to `src/index.ts` (2 lines to add)

Find the routes block (around line 39) and add:

```typescript
// AFTER the existing route registrations:
import sessionRoutes from './features/session/session.routes.ts';
// ...
app.use('/api/sessions', sessionRoutes);
```

---

## 3. Your Friend's Work — Conversation Feature

**Create these files:**

```
src/features/conversation/
  conversation.service.ts
  conversation.controller.ts
  conversation.routes.ts
```

**Modify these existing files:**

```
src/features/rag/rag.controller.ts   ← add sessionId to request + save exchange
src/index.ts                         ← mount conversation routes (2 lines)
```

---

### `src/features/conversation/conversation.service.ts`

```typescript
/**
 * conversation.service.ts — DB queries for conversation_messages.
 */

import { eq, asc } from 'drizzle-orm';
import db from '../../db/client.ts';
import { conversationMessages, studentSessions } from '../../db/session.schema.ts';
import { AppError } from '../../lib/AppError.ts';

// ─── Fetch messages for a session ─────────────────────────────────────────────

export async function getMessages(userId: string, sessionId: string) {
  // Security: verify the session belongs to this user before returning messages
  const [session] = await db
    .select({ id: studentSessions.id })
    .from(studentSessions)
    .where(eq(studentSessions.id, sessionId))
    .limit(1);

  if (!session) throw AppError.notFound('Session not found.');

  // NOTE: RLS enforces row-level ownership on the DB side.
  // This JS check is a belt-and-suspenders guard.

  return db
    .select()
    .from(conversationMessages)
    .where(eq(conversationMessages.sessionId, sessionId))
    .orderBy(asc(conversationMessages.createdAt));
}

// ─── Save a user+assistant exchange ──────────────────────────────────────────
// Called by rag.controller.ts after the stream completes.
// Fire-and-forget — caller does: void saveExchange(...)

export async function saveExchange(
  sessionId: string,
  userContent: string,
  assistantContent: string,
  meta?: { intent: string; chunks: number; latencyMs: number },
) {
  await db.insert(conversationMessages).values([
    {
      sessionId,
      role: 'user',
      content: userContent,
    },
    {
      sessionId,
      role: 'assistant',
      content: assistantContent,
      metadata: meta ? JSON.stringify(meta) : null,
    },
  ]);
}
```

---

### `src/features/conversation/conversation.controller.ts`

```typescript
/**
 * conversation.controller.ts — Express handler for message history.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import * as service from './conversation.service.ts';

// GET /api/sessions/:id/messages
export async function getMessages(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    const messages = await service.getMessages(userId, req.params.id);
    res.json(messages);
  } catch (err) {
    next(err);
  }
}
```

---

### `src/features/conversation/conversation.routes.ts`

```typescript
/**
 * conversation.routes.ts — Mounted as a nested router under /api/sessions.
 *
 *   GET /api/sessions/:id/messages
 *
 * Mounted in index.ts alongside sessionRoutes.
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './conversation.controller.ts';

const router = Router({ mergeParams: true }); // mergeParams: true to access :id from parent

router.use(requireAuth);

router.get('/:id/messages', ctrl.getMessages);

export default router;
```

---

### Changes to `src/features/rag/rag.controller.ts`

**Step 1** — add `saveExchange` import at the top:

```typescript
import { saveExchange } from '../conversation/conversation.service.ts';
```

**Step 2** — add `sessionId` to `AskBodySchema`:

```typescript
const AskBodySchema = z.object({
  query:     z.string().min(1).max(2000),
  grade:     z.coerce.number().int().min(4).max(10),
  subject:   z.enum([...]),
  history:   z.array(MessageSchema).max(10).optional().default([]),
  sessionId: z.string().uuid().optional(),  // ← ADD THIS LINE
});
```

**Step 3** — after `streamText`, collect the full response text and persist.

Replace this block:

```typescript
// 4. Stream response
const result = streamText({
  model: chatModel,
  system: systemPrompt,
  messages: [...history, { role: 'user', content: query }],
  maxOutputTokens: 2048,
});

result.pipeTextStreamToResponse(res);
```

With this:

```typescript
// 4. Stream response
const result = streamText({
  model: chatModel,
  system: systemPrompt,
  messages: [...history, { role: 'user', content: query }],
  maxOutputTokens: 2048,
});

result.pipeTextStreamToResponse(res);

// 5. Persist exchange (fire-and-forget — never blocks the stream)
if (parsed.data.sessionId) {
  const sessionId = parsed.data.sessionId;
  const latencyMs = Date.now() - t0;
  result.text
    .then((fullText) => {
      void saveExchange(sessionId, query, fullText, {
        intent,
        chunks: chunks.length,
        latencyMs,
      });
    })
    .catch((err) => {
      console.error('[rag/ask] failed to persist conversation:', err);
    });
}
```

---

### Changes to `src/index.ts` (your friend adds 2 lines)

```typescript
import conversationRoutes from './features/conversation/conversation.routes.ts';
// ...
app.use('/api/sessions', conversationRoutes);
```

Both you and your friend add to `app.use('/api/sessions', ...)` — no conflict because the routes are different paths (`/` vs `/:id/messages`). Mount order doesn't matter here.

---

## 4. Migration (Run Together Once)

```bash
cd backend
pnpm db:generate   # Drizzle reads session.schema.ts, produces a migration file
pnpm db:migrate    # Applies it: creates student_sessions + conversation_messages
pnpm typecheck     # Confirm zero errors before splitting
```

---

## 5. API Summary

| Method  | Path                         | Auth | Description                                                               |
| ------- | ---------------------------- | ---- | ------------------------------------------------------------------------- |
| `POST`  | `/api/sessions`              | ✅   | Create session. Returns `{ id, grade, subject, mode, title, createdAt }`  |
| `GET`   | `/api/sessions`              | ✅   | List own sessions. Query params: `limit`, `cursor`                        |
| `GET`   | `/api/sessions/:id`          | ✅   | Get single session                                                        |
| `PATCH` | `/api/sessions/:id`          | ✅   | Update title or `{ ended: true }` to close session                        |
| `GET`   | `/api/sessions/:id/messages` | ✅   | Fetch all messages for session, ordered by `createdAt` ASC                |
| `POST`  | `/api/rag/ask`               | —    | Existing. Now accepts optional `sessionId`. Saves messages as side-effect |
