# 🖥️ BACKEND AGENT CONFIGURATION

# Express + TypeScript + Drizzle

**Scope:** `backend/` directory only
**Overrides:** Root `AGENTS.md` for backend-specific rules
**Read After:** `AGENTS.md` (root) + tool-specific (`CLAUDE.md` or `GEMINI.md`)

---

## QUICK REFERENCE

| Topic              | Rule                                             |
| ------------------ | ------------------------------------------------ |
| **Framework**      | Express 5.2 + TypeScript 5.9 (strict mode)       |
| **Database**       | Drizzle 0.45 ORM only (no raw SQL)               |
| **Testing**        | PHASE 1: integration tests (TBD setup)           |
| **Error Handling** | Use AppError class with factory methods          |
| **Auth**           | Supabase JWT + RLS. Check ownership explicitly   |
| **Streaming**      | Vercel AI SDK 6.0 (`streamText`, `streamObject`) |
| **Secrets**        | NEVER commit backend/.env                        |

---

## PROJECT STRUCTURE

```
backend/
├── AGENTS.md                    ← THIS FILE
├── src/
│   ├── index.ts                 ← Server entry, middleware setup
│   ├── features/                ← Feature modules (one per folder)
│   │   ├── session/             ← Session management (core feature)
│   │   │   ├── session.controller.ts    ← HTTP handlers
│   │   │   ├── session.service.ts       ← Business logic
│   │   │   ├── session.routes.ts        ← Express routes
│   │   │   ├── session.schema.ts        ← Request/response types
│   │   │   └── session.test.ts          ← Integration tests (PHASE 1)
│   │   ├── conversation/        ← Chat messages
│   │   ├── rag/                 ← RAG pipeline + embeddings
│   │   ├── lesson-plan/         ← Lesson planning
│   │   ├── voice/               ← STT/TTS services
│   │   ├── student/             ← Profile management
│   │   └── admin/               ← Admin features
│   │
│   ├── db/                      ← Drizzle schemas
│   │   ├── client.ts            ← DB connection
│   │   ├── session.schema.ts
│   │   ├── conversation.schema.ts
│   │   └── ...other schemas
│   │
│   ├── lib/                     ← Utilities
│   │   ├── AppError.ts          ← Error class
│   │   └── strip-markdown-for-tts.ts
│   │
│   ├── middleware/              ← Express middleware
│   │   └── auth.ts
│   │
│   └── types/                   ← Shared types
│       └── index.ts
│
├── tests/                       ← Test files (PHASE 1+)
│   ├── fixtures/                ← Test data
│   │   ├── sessions.ts
│   │   └── users.ts
│   ├── integration/
│   │   ├── session.test.ts      ← Tests for /api/sessions/*
│   │   ├── rag.test.ts
│   │   ├── conversation.test.ts
│   │   └── auth.test.ts
│   └── setup.ts                 ← Vitest config + DB cleanup
│
├── drizzle/                     ← Migrations
│   ├── 0001_*.sql
│   ├── meta/
│   └── _journal.json
│
├── package.json                 ← Scripts: lint, test, db:migrate
└── tsconfig.json                ← Strict mode
```

---

## FEATURE MODULE PATTERN

### A "Feature" in Backend

Each feature is a self-contained module in `features/`:

```
features/session/
├── session.controller.ts        ← HTTP layer
├── session.service.ts           ← Business logic
├── session.routes.ts            ← Route definitions
├── session.schema.ts            ← TypeScript types
└── session.test.ts              ← Integration tests
```

### Layering Principle

```
    HTTP Request
        ↓
    Controller (validate)
        ↓
    Service (business logic)
        ↓
    Drizzle ORM (database)
        ↓
    Response (HTTP)
```

### Example: Session Controller

```typescript
// session.controller.ts
import { Request, Response } from 'express';
import * as sessionService from './session.service';
import { CreateSessionSchema } from './session.schema';

export async function createSession(req: Request, res: Response) {
  // 1. Get userId from auth middleware
  const userId = req.user?.id;
  if (!userId) throw AppError.unauthorized();

  // 2. Validate input
  const parsed = CreateSessionSchema.safeParse(req.body);
  if (!parsed.success) throw AppError.badRequest(parsed.error.message);

  // 3. Call service (pure business logic)
  const session = await sessionService.createSession(userId, parsed.data);

  // 4. Return typed response
  res.json({ success: true, data: session });
}
```

### Example: Session Service

```typescript
// session.service.ts
import db from '../../db/client';
import { studentSessions } from '../../db/session.schema';
import { AppError } from '../../lib/AppError';

export async function createSession(
  userId: string,
  input: { mode: 'deep_dive' | 'quickfire'; subject: string },
) {
  // Check ownership + any business rules
  const user = await db.query.studentProfiles.findFirst({
    where: (t) => eq(t.userId, userId),
  });

  if (!user) throw AppError.notFound('Student profile not found');

  // Create session
  const session = await db
    .insert(studentSessions)
    .values({
      userId,
      mode: input.mode,
      subject: input.subject,
      grade: user.grade, // ← Grade comes from profile, never from request!
    })
    .returning();

  return session[0];
}
```

---

## ERROR HANDLING

### Use AppError Class (Never Generic Error)

```typescript
// ✅ GOOD
if (!session) throw AppError.notFound('Session not found');

// ✅ GOOD
if (session.userId !== userId) throw AppError.forbidden();

// ✅ GOOD
if (!email.includes('@')) throw AppError.badRequest('Invalid email');

// ❌ BAD
if (!session) throw new Error('Not found');

// ❌ BAD
if (!session) throw new Error('404 error');
```

### AppError Factory Methods

Located in `src/lib/AppError.ts`:

```typescript
export class AppError extends Error {
  constructor(status: number, code: ErrorCode, message: string) {
    // Constructor signature: (status, code, message)
  }

  static badRequest(message: string): AppError;
  static unauthorized(message?: string): AppError;
  static forbidden(message?: string): AppError;
  static notFound(message: string): AppError;
  static conflict(message: string): AppError;
  static pipeline(message: string): AppError; // 500
}
```

### Error Handler Middleware

All errors are caught centrally:

```typescript
// index.ts
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: err.message,
      code: err.code,
    });
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
  });
});
```

---

## DATABASE (DRIZZLE ORM)

### Schema Patterns

```typescript
// session.schema.ts
import { pgTable, text, timestamp, serial } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const studentSessions = pgTable('student_sessions', {
  id: text('id').primaryKey().default(sql`uuid_generate_v4()`),
  userId: text('user_id').notNull().references(...)  // FK
  mode: text('mode').notNull(),  // 'deep_dive' | 'quickfire'
  subject: text('subject').notNull(),
  activeSubStrandLabel: text('active_sub_strand_label'),
  endedAt: timestamp('ended_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})
```

### Query Patterns (Drizzle)

```typescript
// ✅ GOOD: Type-safe queries with Drizzle
const sessions = await db
  .select()
  .from(studentSessions)
  .where(
    and(
      eq(studentSessions.userId, userId),
      isNull(studentSessions.endedAt), // Only open sessions
    ),
  )
  .orderBy(desc(studentSessions.createdAt));

// ✅ GOOD: With relations
const session = await db.query.studentSessions.findFirst({
  where: eq(studentSessions.id, sessionId),
  with: {
    messages: true, // Include related messages
  },
});

// ❌ BAD: Raw SQL (only use for complex vector operations)
// const result = await db.execute(sql`SELECT ... FROM ...`)
```

### Migrations

```bash
# Generate migration after schema changes
cd backend && pnpm db:generate

# Apply migrations
pnpm db:migrate

# View database (Drizzle Studio)
pnpm db:studio
```

---

## AUTHENTICATION & AUTHORIZATION

### Pattern: Check Ownership Explicitly

```typescript
// ✅ GOOD: Always check ownership
export async function deleteSession(userId: string, sessionId: string) {
  const session = await db
    .select({ id: studentSessions.id, userId: studentSessions.userId })
    .from(studentSessions)
    .where(eq(studentSessions.id, sessionId))
    .limit(1);

  if (!session[0]) throw AppError.notFound('Session not found');

  // ← CRITICAL: Verify ownership
  if (session[0].userId !== userId) throw AppError.forbidden();

  // Now safe to delete
  await db.delete(studentSessions).where(eq(studentSessions.id, sessionId));
}

// ✅ GOOD: Middleware extracts user
app.use((req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  const decoded = verifyToken(token); // From Supabase JWT
  req.user = { id: decoded.sub };
  next();
});

// Usage in controller
export async function getSession(req: Request, res: Response) {
  const userId = req.user?.id; // ← From middleware
  const session = await sessionService.getSession(userId, req.params.id);
  res.json({ success: true, data: session });
}
```

---

## AI STREAMING (Vercel AI SDK)

### Pattern: Streaming Text

```typescript
import { streamText } from 'ai'
import { openai } from '@ai-sdk/openai'

export async function tutorChat(req: Request, res: Response) {
  const { messages, sessionId } = req.body
  const userId = req.user?.id

  // Get context from RAG
  const context = await ragService.search(...)

  // Stream response
  const stream = streamText({
    model: openai('gpt-4-turbo'),
    messages: [
      {
        role: 'system',
        content: `You are a Socratic tutor...${context}`
      },
      ...messages
    ]
  })

  // Send streamed response to client
  stream.toDataStream().pipeThrough(new TextEncoderStream()).pipeTo(
    new WritableStream({
      write(chunk) {
        res.write(chunk)
      },
      close() {
        res.end()
      }
    })
  )
}
```

---

## TESTING STRATEGY (PHASE 1)

### Setup Required First

⚠️ **NOTE:** Backend testing infrastructure is not yet in `package.json`. Before writing tests:

```bash
cd backend
pnpm add -D vitest supertest @types/supertest
```

### Test Priorities

```
Priority 1 (PHASE 1 - NOW):
✅ POST /api/sessions/start (create session)
✅ GET /api/sessions (list sessions)
✅ DELETE /api/sessions/:id (delete + ownership check)
✅ RAG embedding + retrieval
✅ Authentication (401/403 responses)

Priority 2 (PHASE 2 - Next sprint):
⚠️  Regression tests for bugs
⚠️  Edge cases discovered in staging

Priority 3 (PHASE 3 - Later):
❌  Full coverage (too slow, diminishing returns)
```

### Test File Structure

```typescript
// backend/tests/integration/session.test.ts
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import app from '../../src/index';
import { cleanupDatabase, createTestUser, createTestSession } from '../fixtures/setup';

describe('POST /api/sessions/start', () => {
  let testToken: string;

  beforeAll(async () => {
    testToken = await createTestUser();
  });

  afterEach(async () => {
    await cleanupDatabase();
  });

  it('should create a new session', async () => {
    const res = await request(app)
      .post('/api/sessions/start')
      .set('Authorization', `Bearer ${testToken}`)
      .send({
        mode: 'deep_dive',
        subject: 'mathematics',
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data.id');
    expect(res.body.data.mode).toBe('deep_dive');
  });

  it('should return 401 without auth token', async () => {
    const res = await request(app)
      .post('/api/sessions/start')
      .send({ mode: 'deep_dive', subject: 'mathematics' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('should not allow grade spoofing', async () => {
    const res = await request(app)
      .post('/api/sessions/start')
      .set('Authorization', `Bearer ${testToken}`)
      .send({
        mode: 'deep_dive',
        subject: 'mathematics',
        grade: 13, // ← Should be ignored!
      });

    expect(res.body.data.grade).toBe(7); // From user profile, not request
  });
});
```

### Running Tests

```bash
cd backend

# Run all tests
pnpm test

# Watch mode (during development)
pnpm test:watch

# Single file
pnpm test session.test.ts

# Verbose output
pnpm test -- --reporter=verbose
```

### Test Fixtures

```typescript
// backend/tests/fixtures/setup.ts
import db from '../../src/db/client'
import { studentProfiles, studentSessions } from '../../src/db/*'

export async function createTestUser(overrides = {}) {
  const profile = await db.insert(studentProfiles).values({
    userId: 'test-user-' + Date.now(),
    firstName: 'Test',
    grade: 7,
    ...overrides
  }).returning()

  // Return JWT token (mocked or real)
  return generateTestToken(profile[0].userId)
}

export async function cleanupDatabase() {
  // Delete all test data
  await db.delete(studentSessions).where(...)
  await db.delete(studentProfiles).where(...)
  await db.delete(conversationMessages).where(...)
}
```

---

## SCRIPTS

### npm/pnpm Commands

```bash
# Development
pnpm dev                    # Start dev server with hot reload

# Building
pnpm build                  # Compile TypeScript
pnpm typecheck             # Type check only (fast)

# Code quality
pnpm lint                  # ESLint check
pnpm lint:fix              # ESLint + auto-fix
pnpm format                # Prettier format
pnpm format:check          # Prettier check

# Database
pnpm db:generate           # Create migration
pnpm db:migrate            # Run migrations
pnpm db:studio            # Open Drizzle Studio (GUI)

# Testing (add to package.json)
pnpm test                  # Run all tests (Vitest)
pnpm test:watch            # Watch mode
```

---

## PACKAGE DEPENDENCIES

### Key Packages (Reference)

```json
{
  "dependencies": {
    "express": "^5.2.1",
    "typescript": "^5.9.3",
    "drizzle-orm": "^0.45.1",
    "drizzle-kit": "^0.31.9",
    "@ai-sdk/openai": "^0.0.x",
    "ai": "^6.0.97",
    "@supabase/supabase-js": "^2.97.0"
  },
  "devDependencies": {
    "@types/express": "^5.0.6",
    "eslint": "^9.20.0",
    "prettier": "^3.8.1",
    "typescript-eslint": "^8.20.0"
  }
}
```

---

## DO & DON'T

### ✅ DO

- ✅ Use Drizzle for all DB queries
- ✅ Throw AppError with factory methods
- ✅ Check ownership before mutations
- ✅ Use typed responses (schema)
- ✅ Write integration tests for critical paths
- ✅ Stream AI responses with Vercel SDK
- ✅ Extract grade/metadata from user profile, not requests

### ❌ DON'T

- ❌ Commit backend/.env
- ❌ Use `any` types
- ❌ Trust user input for grade/subscription data
- ❌ Write raw SQL (except complex vector ops)
- ❌ Throw generic Error (use AppError)
- ❌ Forget ownership checks
- ❌ Mix business logic in controllers

---

## TROUBLESHOOTING

**Q: "Type 'X' is not assignable to param of type 'Y'"**
A: Check schema type. Use Drizzle type helpers: `InferSelectModel`, `InferInsertModel`

**Q: "Cannot log in - JWT invalid"**
A: Verify token format. Should be: `Authorization: Bearer eyJ...`

**Q: "Database migration failed"**
A: Check for naming conflicts. Run `pnpm db:studio` to inspect state.

**Q: "Streaming stops on 404"**
A: Verify chat endpoint returns status 200 even if no context found. Don't throw errors during stream.

---

## NEXT STEPS

1. Read `AGENTS.md` (root) for universal rules
2. Read tool-specific file: `CLAUDE.md` or `GEMINI.md`
3. Start with PHASE 1 tests: session routes
4. Implement features using layering pattern
5. Commit with "Co-Authored-By: [Model]" footer

---

**Last updated:** 2026-03-17
**Tech Stack:** Express 5.2, TypeScript 5.9, Drizzle 0.45, AI SDK 6.0
