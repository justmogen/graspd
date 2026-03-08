# Frontend: Session & Conversation Connection Guide

> For whoever is wiring the frontend to the session/conversation backend.  
> **Do not create any file listed under "already exists".**  
> For each existing file, only the specific changes are described — do not rewrite the whole file.

---

## 1. What You Are Building — Plain English

Right now the session configurator logs to the console and the tutoring page has hardcoded grade/subject. After this work:

1. Student picks subject + mode in the configurator → clicks Start Session
2. Frontend calls `POST /api/sessions` → backend creates a DB row, returns `{ id, grade, subject, mode }`
3. Frontend navigates to `/tutoring?sessionId=xxx&subject=xxx` (either because the configurator explicitly requested one or because the RAG endpoint generated one and sent it back in `X-Graspd-Session-Id`).
4. Tutoring page reads those URL params on mount
5. Tutoring page calls `GET /api/sessions/:id/messages` → gets prior messages (empty on first visit)
6. All subsequent `/api/rag/ask` calls include `sessionId` in the body. If the frontend doesn't yet have an id but the user is authenticated, the backend will create a session on‑the‑fly and return the new `sessionId` in an `X-Graspd-Session-Id` header. The client stores it and updates the URL so history can be fetched later.
7. When the student leaves, frontend calls `PATCH /api/sessions/:id  { ended: true }`

"Continue where I left off" = steps 4–6 — the history comes back from the DB, Zustand is hydrated, the student sees the full prior conversation.

---

## 2. What Already Exists — Do Not Recreate

| File                                                              | What it does now                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/lib/api-client.ts`                                           | Axios instance + `apiStream` function. All API calls go through this.                |
| `src/features/sessionConfigurator/store/useSessionConfigStore.ts` | Zustand store with `initializeSession` stubbed as `console.warn`                     |
| `src/features/sessionConfigurator/components/configurator.tsx`    | Calls `initializeSession` from the store when Start Session is clicked               |
| `src/features/tutoring/store/tutoring-store.ts`                   | Zustand store with `grade`, `subject`, `messages`, `sendMessage`, `streamAIResponse` |
| `src/features/tutoring/index.tsx`                                 | Tutoring page component. Uses the store. Grade/subject are hardcoded defaults.       |
| `src/routes/tutoring/index.tsx`                                   | TanStack Router route for `/tutoring/`                                               |
| `src/routes/session-config/index.tsx`                             | TanStack Router route for `/session-config/`                                         |

---

## 3. New Files to Create

```
src/lib/session-api.ts           ← axios wrappers for session endpoints
src/features/tutoring/hooks/
  use-session-history.ts         ← TanStack Query hook: GET /api/sessions/:id/messages
```

---

## 4. New File: `src/lib/session-api.ts`

This is the API layer. All session HTTP calls go here. Keep it separate from `api-client.ts` because that file is shared infrastructure — domain-specific calls belong in their own file.

```typescript
/**
 * session-api.ts — HTTP wrappers for /api/sessions endpoints.
 *
 * Called by:
 *   - useSessionConfigStore.initializeSession  (POST /api/sessions)
 *   - Tutoring page on unmount                 (PATCH /api/sessions/:id → ended)
 *   - useSessionHistory hook                   (GET /api/sessions/:id/messages)
 */

import api from './api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Session {
  id: string;
  userId: string;
  mode: 'deep_dive' | 'quickfire';
  grade: number;
  subject: string;
  title: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: string | null; // JSON string — parse if you need intent/chunks/latency
  createdAt: string;
}

// ─── Requests ─────────────────────────────────────────────────────────────────

export interface CreateSessionPayload {
  mode: 'deep_dive' | 'quickfire';
  subject: string;
  // grade is NOT sent — backend fetches it from the student profile
}

// ─── API calls ────────────────────────────────────────────────────────────────

export async function createSession(payload: CreateSessionPayload): Promise<Session> {
  const { data } = await api.post<Session>('/sessions', payload);
  return data;
}

export async function getSessionMessages(sessionId: string): Promise<ConversationMessage[]> {
  const { data } = await api.get<ConversationMessage[]>(`/sessions/${sessionId}/messages`);
  return data;
}

export async function endSession(sessionId: string): Promise<Session> {
  const { data } = await api.patch<Session>(`/sessions/${sessionId}`, { ended: true });
  return data;
}

export async function updateSessionTitle(sessionId: string, title: string): Promise<Session> {
  const { data } = await api.patch<Session>(`/sessions/${sessionId}`, { title });
  return data;
}
```

---

## 5. New File: `src/features/tutoring/hooks/use-session-history.ts`

This hook calls `GET /api/sessions/:id/messages` via TanStack Query. It only fires when a `sessionId` is present.

```typescript
/**
 * use-session-history.ts — TanStack Query hook for conversation history.
 *
 * Fetches prior messages when the tutoring page mounts with a sessionId.
 * Returns them in the same shape as ChatMessage so the store can hydrate directly.
 */

import { useQuery } from '@tanstack/react-query';
import { getSessionMessages } from '@/lib/session-api';
import type { ChatMessage } from '@/features/tutoring/types';

export function useSessionHistory(sessionId: string | null) {
  return useQuery({
    queryKey: ['session-messages', sessionId],
    queryFn: async (): Promise<ChatMessage[]> => {
      if (!sessionId) return [];
      const messages = await getSessionMessages(sessionId);
      // Convert DB shape → ChatMessage shape used by the store
      return messages.map((m) => ({
        id: m.id,
        role: m.role as 'user' | 'assistant',
        content: m.content,
        createdAt: new Date(m.createdAt).getTime(),
      }));
    },
    enabled: !!sessionId, // don't run if no sessionId
    staleTime: Infinity, // don't refetch — history doesn't change mid-session
    gcTime: 1000 * 60 * 30, // keep in cache 30 min
  });
}
```

---

## 6. Changes to Existing Files

### 6a. `src/features/sessionConfigurator/store/useSessionConfigStore.ts`

**What to change:** Replace the `initializeSession` stub. It should call the API, store the returned `sessionId`, then navigate.

**Add these imports at the top:**

```typescript
import { useNavigate } from '@tanstack/react-router';
import { createSession } from '@/lib/session-api';
```

**Add `sessionId` to the state interface:**

```typescript
interface SessionConfigState {
  activeMode: SessionModeId;
  difficulty: DifficultyLevel;
  subject: string;
  questionDensity: number;
  aiHints: boolean;
  strictTimer: boolean;
  sessionId: string | null; // ← ADD THIS
  isStarting: boolean; // ← ADD THIS (loading state for the button)
}
```

**Add `isStarting` and `sessionId` to initial state:**

```typescript
  activeMode: 'quickfire',
  difficulty: 'medium',
  subject: 'Mathematics',
  questionDensity: 20,
  aiHints: false,
  strictTimer: false,
  sessionId: null,     // ← ADD
  isStarting: false,   // ← ADD
```

**Replace the entire `initializeSession` function:**

```typescript
  initializeSession: async () => {
    const state = get();
    set({ isStarting: true });

    try {
      // Map display subject (e.g. "Mathematics") to DB enum value (e.g. "mathematics")
      const subjectId = state.subject.toLowerCase().replace(/ /g, '_');

      const session = await createSession({
        mode: state.activeMode === 'deep_dive' ? 'deep_dive' : 'quickfire',
        subject: subjectId,
      });

      set({ sessionId: session.id, isStarting: false });

      // Navigate — useNavigate can't be called inside Zustand, so we export
      // the sessionId and navigate from the component. See section 6b below.
      // OR: use a global router ref. See note at bottom of this section.

    } catch (err) {
      set({ isStarting: false });
      console.error('[session] failed to create session:', err);
    }
  },
```

**Navigation note:** Zustand stores can't call `useNavigate` (it's a React hook). The cleanest pattern is to navigate from the component, not the store. See section 6b.

---

### 6b. `src/features/sessionConfigurator/components/configurator.tsx`

**What to change:** After `initializeSession` resolves, read `sessionId` from the store and navigate.

**Add this import:**

```typescript
import { useNavigate } from '@tanstack/react-router';
```

**Inside the `Configurator` component, add:**

```typescript
const navigate = useNavigate();
const sessionId = useSessionConfigStore((s) => s.sessionId);
const isStarting = useSessionConfigStore((s) => s.isStarting);

// When sessionId becomes non-null, navigate to tutoring
useEffect(() => {
  if (sessionId) {
    const subject = useSessionConfigStore.getState().subject.toLowerCase().replace(/ /g, '_');
    void navigate({ to: '/tutoring', search: { sessionId, subject } });
  }
}, [sessionId, navigate]);
```

**Pass `isStarting` down to the TuningPanel's button** so it shows a loading state:

```tsx
<TuningPanel
  // ... existing props ...
  isStarting={isStarting} // ← ADD to props
  onInitialize={initializeSession}
/>
```

In `TuningPanel`, the "Start Session" button should be:

```tsx
<button disabled={isStarting} onClick={onInitialize}>
  {isStarting ? 'Starting…' : 'Start Session'}
</button>
```

---

### 6c. `src/routes/tutoring/index.tsx`

**What to change:** The route needs to declare that it accepts `sessionId` and `subject` as search params so TanStack Router knows about them.

**Replace the entire file with:**

```typescript
import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import TutoringPage from '@/features/tutoring';

// Declare the search params this route accepts
const searchParamsSchema = z.object({
  sessionId: z.string().uuid().optional(),
  subject: z.string().optional(),
});

export const Route = createFileRoute('/tutoring/')({
  validateSearch: searchParamsSchema,
  component: TutoringPage,
});
```

---

### 6d. `src/features/tutoring/index.tsx` (TutoringPage)

**What to change:** Read `sessionId` + `subject` from URL params, fetch history, hydrate the store, and call `endSession` on unmount.

**Add these imports:**

```typescript
import { useEffect } from 'react';
import { useSearch } from '@tanstack/react-router';
import { useSessionHistory } from './hooks/use-session-history';
import { endSession } from '@/lib/session-api';
```

**Inside the component, add (near the top of the function body):**

```typescript
// Read URL search params
const { sessionId = null, subject: subjectParam } = useSearch({ from: '/tutoring/' });

// Fetch prior conversation history via TanStack Query
const { data: historyMessages, isSuccess: historyLoaded } = useSessionHistory(sessionId);

// Hydrate Zustand store with URL subject + session history
useEffect(() => {
  if (subjectParam) {
    setSubject(subjectParam);
  }
}, [subjectParam, setSubject]);

useEffect(() => {
  if (historyLoaded && historyMessages && historyMessages.length > 0) {
    // Replace the store's empty messages array with the fetched history
    useTutoringStore.setState({ messages: historyMessages });
  }
}, [historyLoaded, historyMessages]);

// End the session when the student leaves the page
useEffect(() => {
  if (!sessionId) return;
  return () => {
    // Cleanup: mark session as ended in the DB
    void endSession(sessionId).catch(console.error);
  };
}, [sessionId]);
```

---

### 6e. `src/features/tutoring/store/tutoring-store.ts`

**What to change:** Two things:

1. Add `sessionId` to state so `streamAIResponse` can include it
2. Pass `sessionId` to `/api/rag/ask`

**Add to the state interface:**

```typescript
sessionId: string | null;
setSessionId: (id: string | null) => void;
```

**Add to initial state:**

```typescript
sessionId: null,
```

**Add the action:**

```typescript
setSessionId: (id) => set({ sessionId: id }),
```

**In `streamAIResponse`, add `sessionId` to the request body:**

```typescript
async function streamAIResponse(
  grade: number,
  subject: string,
  query: string,
  history: { role: 'user' | 'assistant'; content: string }[],
) {
  const { sessionId } = useTutoringStore.getState(); // ← ADD THIS

  // ...existing code...

  const stream = apiStream('/rag/ask', {
    query,
    grade,
    subject,
    history,
    sessionId: sessionId ?? undefined, // ← ADD THIS
  });

  // ...rest of existing code unchanged...
}
```

---

## 7. Data Flow Diagram

```
[SessionConfigurator]
  user picks mode + subject
  clicks "Start Session"
  → POST /api/sessions  { mode, subject }
  ← { id, grade, subject, mode, ... }
  store: sessionId = response.id
  navigate to /tutoring?sessionId=XXX&subject=mathematics

[/tutoring/index.tsx route mounts]
  reads sessionId + subject from URL search params
  calls useSessionHistory(sessionId)
  → GET /api/sessions/:id/messages
  ← [] (empty on first session)
  useTutoringStore.setState({ messages: [] })

[Student types a message]
  useTutoringStore.sendMessage("explain photosynthesis")
  → POST /api/rag/ask  { query, grade, subject, history, sessionId }
  ← streaming text chunks
  store appends chunks to assistant message
  [BACKEND SIDE EFFECT]: saves user + assistant messages to conversation_messages

[Student closes tab / navigates away]
  useEffect cleanup fires
  → PATCH /api/sessions/:id  { ended: true }
  session.endedAt = now()

[Student returns later from dashboard]
  /tutoring?sessionId=same-id&subject=mathematics
  useSessionHistory(sessionId)
  → GET /api/sessions/:id/messages
  ← [{ role:'user', content:'...' }, { role:'assistant', content:'...' }, ...]
  useTutoringStore.setState({ messages: priorHistory })
  Student sees full conversation
```

---

## 8. Summary of Changes Per File

| File                                                              | Action     | Change                                                             |
| ----------------------------------------------------------------- | ---------- | ------------------------------------------------------------------ |
| `src/lib/session-api.ts`                                          | **Create** | Full file as shown                                                 |
| `src/features/tutoring/hooks/use-session-history.ts`              | **Create** | Full file as shown                                                 |
| `src/features/sessionConfigurator/store/useSessionConfigStore.ts` | **Modify** | Add `sessionId`, `isStarting` state; replace `initializeSession`   |
| `src/features/sessionConfigurator/components/configurator.tsx`    | **Modify** | Add `useEffect` to navigate on `sessionId`; pass `isStarting` down |
| `src/routes/tutoring/index.tsx`                                   | **Modify** | Add `validateSearch` with zod schema                               |
| `src/features/tutoring/index.tsx`                                 | **Modify** | Read URL params, fetch history, hydrate store, cleanup on unmount  |
| `src/features/tutoring/store/tutoring-store.ts`                   | **Modify** | Add `sessionId` state; pass it in `apiStream` call                 |
