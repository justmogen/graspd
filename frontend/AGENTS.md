# 🎨 FRONTEND AGENT CONFIGURATION

# React + Vite + TanStack Query + Zustand

**Scope:** `frontend/` directory only
**Overrides:** Root `AGENTS.md` for frontend-specific rules
**Read After:** `AGENTS.md` (root) + tool-specific (`CLAUDE.md` or `GEMINI.md`)

---

## QUICK REFERENCE

| Topic              | Rule                                                     |
| ------------------ | -------------------------------------------------------- |
| **Framework**      | React 19.2 + Vite 7.3 + TypeScript 5.9 (strict)          |
| **Routing**        | TanStack Router 1.163 (file-based)                       |
| **State**          | Zustand 5.0 (UI) + TanStack Query 5.90 (server state)    |
| **Styling**        | Tailwind v4 + Lucide React + design tokens               |
| **Component Size** | MAX 200 lines (split into subcomponents)                 |
| **Testing**        | Skip unit tests, focus on E2E (Playwright) in PHASE 2    |
| **Design System**  | Use only prefixed tokens (text-primary, bg-surface, etc) |

---

## PROJECT STRUCTURE

```
frontend/
├── AGENTS.md                    ← THIS FILE
├── src/
│   ├── main.tsx                 ← Entry point
│   ├── __root.tsx               ← Root layout (TanStack Router)
│   │
│   ├── features/                ← Feature modules (one per folder)
│   │   ├── tutoring/            ← Main tutoring interface
│   │   │   ├── index.tsx        ← Main page (≤200 lines)
│   │   │   ├── types.ts         ← Feature types
│   │   │   ├── components/
│   │   │   │   ├── chat-panel.tsx       ← Subcomponent
│   │   │   │   ├── subject-sidebar.tsx  ← Subcomponent
│   │   │   │   └── message-actions.tsx  ← Subcomponent
│   │   │   ├── hooks/
│   │   │   │   ├── use-sessions.ts      ← TanStack Query hook
│   │   │   │   └── use-tts-playback.ts  ← Custom logic hook
│   │   │   └── store/
│   │   │       └── tutoring-store.ts    ← Zustand store
│   │   │
│   │   ├── dashboard/
│   │   ├── lessonPlan/
│   │   ├── profile/
│   │   ├── auth/
│   │   └── ...other features
│   │
│   ├── components/
│   │   └── ui/                  ← Reusable UI components
│   │       ├── button.tsx
│   │       ├── empty-state.tsx
│   │       └── skeleton.tsx
│   │
│   ├── lib/                     ← Utilities
│   │   ├── api-client.ts        ← Axios instance
│   │   ├── session-api.ts       ← Session API calls
│   │   ├── lesson-plan-api.ts   ← Lesson plan API calls
│   │   ├── cn.ts                ← Tailwind class merger
│   │   └── strip-markdown-for-tts.ts
│   │
│   ├── routes/                  ← TanStack Router routes
│   │   ├── tutoring.tsx
│   │   ├── dashboard.tsx
│   │   ├── auth/
│   │   └── ...other routes
│   │
│   ├── stores/                  ← Global Zustand stores
│   │   ├── user-store.ts        ← Current user (profile, grade, etc)
│   │   └── ui-store.ts          ← Global UI state (theme, etc)
│   │
│   ├── styles/
│   │   ├── globals.css          ← Global Tailwind
│   │   ├── components.css       ← Component utilities
│   │   ├── keyframes.css        ← Animations
│   │   └── utilities.css        ← Custom utilities
│   │
│   └── types/
│       └── index.ts             ← Shared types
│
├── tests/                       ← E2E tests (PHASE 2+)
│   └── tutoring.e2e.ts
│
└── package.json
```

---

## DESIGN SYSTEM & TAILWIND

### Usage Rule: ONLY Design Tokens

Never use raw Tailwind classes. Always use pre-defined tokens:

```tsx
// ✅ GOOD: Using design tokens
<div className="bg-surface border border-border rounded-lg p-4">
  <p className="text-foreground font-semibold">Session Details</p>
  <p className="text-muted text-sm">Created 2 hours ago</p>
</div>

// ❌ BAD: Raw Tailwind classes
<div className="bg-white border border-gray-200 rounded-lg p-4">
  <p className="text-gray-900 font-semibold">Session Details</p>
  <p className="text-gray-500 text-sm">Created 2 hours ago</p>
</div>
```

### Available Design Tokens

```
Text Colors:
  text-foreground      ← Primary text (dark mode: white)
  text-muted          ← Secondary text (lower contrast)
  text-faint          ← Tertiary/placeholder (very soft)
  text-primary        ← Brand color (indigo)
  text-error          ← Destructive actions (red)
  text-success        ← Positive feedback (green)
  text-info           ← Informational (blue)

Background Colors:
  bg-background       ← Page background
  bg-surface          ← Card/component background
  bg-raised           ← Slightly elevated surface
  bg-primary          ← Brand background
  bg-primary-muted    ← Softer brand background

Borders:
  border-border       ← Default border (use with border class)
  ring-primary/10     ← Focus ring

Examples:
  className="text-error"                    ← Red text
  className="bg-primary-muted p-3 rounded"  ← Soft brand background
  className="border border-border rounded"  ← Card border
```

### Tailwind v4 Syntax

```css
/* globals.css */
@import 'tailwindcss/base';
@import 'tailwindcss/components';
@import 'tailwindcss/utilities';

@theme {
  --color-primary: #6366f1;
  --color-primary-muted: rgba(99, 102, 241, 0.1);
  --color-error: #ff6b6b;
  /* ... etc */
}
```

---

## COMPONENT PATTERNS

### Rule: Components ≤ 200 Lines

```typescript
// ✅ GOOD: Split into subcomponents
// features/tutoring/index.tsx (100 lines)
export default function TutoringPage() {
  const { messages, sendMessage } = useTutoringStore()

  return (
    <div>
      <SubjectSidebar />
      <ChatPanel messages={messages} onSend={sendMessage} />
      <SessionHistoryPanel />
    </div>
  )
}

// features/tutoring/components/chat-panel.tsx (180 lines)
export function ChatPanel({ messages, onSend }) {
  return (
    <div>
      {/* Message rendering, etc */}
    </div>
  )
}

// ❌ BAD: All in one file (450 lines)
// Sidebar + Chat + History + Floating Menu all mixed
```

### Component File Template

```typescript
// features/[feature]/components/[component].tsx

import { useState } from 'react'
import { cn } from '@/lib/cn'

interface ComponentProps {
  title: string
  onAction: () => void
}

export function MyComponent({ title, onAction }: ComponentProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className={cn(
      'p-4 rounded-lg border border-border',
      isOpen && 'bg-surface'
    )}>
      <h2 className="text-foreground font-semibold">{title}</h2>
      <button
        className="mt-2 px-4 py-2 rounded bg-primary text-inverse"
        onClick={() => {
          onAction()
          setIsOpen(false)
        }}
      >
        Action
      </button>
    </div>
  )
}
```

---

## STATE MANAGEMENT

### Zustand (UI State)

Use for ephemeral UI state (open/closed, selected filter, etc):

```typescript
// features/tutoring/store/tutoring-store.ts
import { create } from 'zustand'

interface TutoringState {
  subject: string
  activeTopicId: string | null
  messages: ChatMessage[]
  voiceMode: boolean

  setSubject: (id: string) => void
  setTopicId: (id: string | null) => void
  toggleVoiceMode: () => void
}

export const useTutoringStore = create<TutoringState>((set, get) => ({
  subject: 'mathematics',
  activeTopicId: null,
  messages: [],
  voiceMode: false,

  setSubject: (subject) => set({ subject }),
  setTopicId: (activeTopicId) => set({ activeTopicId }),
  toggleVoiceMode: () => set((s) => ({ voiceMode: !s.voiceMode }))
}))

// Usage in component
function MyComponent() {
  const { subject, toggleVoiceMode } = useTutoringStore()

  return (
    <button onClick={toggleVoiceMode}>
      Voice: {subject}
    </button>
  )
}
```

### TanStack Query (Server State)

Use for data from API (sessions, user profile, etc):

```typescript
// features/tutoring/hooks/use-sessions.ts
import { useQuery, useMutation } from '@tanstack/react-query'
import { listSessions, deleteSession } from '@/lib/session-api'

const sessionKeys = {
  all: ['sessions'],
  list: (params) => [...sessionKeys.all, 'list', params]
}

export function useSessions() {
  return useQuery({
    queryKey: sessionKeys.all,
    queryFn: () => listSessions(),
    staleTime: 1000 * 60  // 1 minute
  })
}

export function useDeleteSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sessionId: string) => deleteSession(sessionId),
    onSuccess: (_, deletedId) => {
      // Optimistically remove from list
      queryClient.setQueryData(sessionKeys.all, (old) => {
        if (!old) return []
        return old.filter((s) => s.id !== deletedId)
      })
    }
  })
}

// Usage
function SessionList() {
  const { data: sessions, isLoading } = useSessions()
  const { mutate: delete Session } = useDeleteSession()

  return (
    <div>
      {sessions?.map((s) => (
        <button key={s.id} onClick={() => deleteSession(s.id)}>
          Delete
        </button>
      ))}
    </div>
  )
}
```

---

## ROUTING (TanStack Router)

### File-Based Routing

```
src/routes/
├── __root.tsx               ← Root layout (applied to all)
├── index.tsx                ← / (home/dashboard)
├── auth/
│   └── login.tsx            ← /auth/login
├── tutoring/
│   ├── index.tsx            ← /tutoring
│   └── $sessionId.tsx       ← /tutoring/:sessionId
└── profile.tsx              ← /profile
```

### Example Route

```typescript
// src/routes/tutoring/index.tsx
import { useParams } from '@tanstack/react-router'
import { useTutoringStore } from '@/features/tutoring/store'

export default function TutoringPage() {
  const { sessionId } = useParams()  // From URL
  const { selectSession } = useTutoringStore()

  return (
    <div>
      <TutoringUI />
    </div>
  )
}
```

---

## API INTEGRATION

### Typed API Calls

```typescript
// lib/session-api.ts
import api from './api-client'

export interface Session {
  id: string
  mode: 'deep_dive' | 'quickfire'
  subject: string
  createdAt: string
}

export async function listSessions(): Promise<Session[]> {
  const { data } = await api.get<Session[]>('/sessions')
  return data
}

export async function deleteSession(id: string): Promise<void> {
  await api.delete(`/sessions/${id}`)
}

// Usage with TQ
const { data } = useQuery({
  queryFn: () => listSessions()  ← Fully typed!
})
```

---

## TESTING (PHASE 1: SKIP, PHASE 2: E2E ONLY)

### Why Skip Component Tests?

- Too slow to maintain (every UI change breaks tests)
- Limited value (catch presentation bugs only)
- Better to use manual testing + E2E for critical flows

### Phase 2: E2E Tests (Playwright)

```typescript
// tests/tutoring.e2e.ts
import { test, expect } from '@playwright/test';

test('user can start tutoring session', async ({ page }) => {
  // Navigate to app
  await page.goto('http://localhost:5173/tutoring');

  // Click "Mathematics"
  await page.click('[data-test="subject-math"]');

  // Select topic
  await page.click('[data-test="topic-algebra"]');

  // Verify chat loads
  await expect(page.locator('[data-test="chat-input"]')).toBeVisible();

  // Type message
  await page.fill('[data-test="chat-input"]', 'How do I solve x+5=10?');
  await page.press('[data-test="chat-input"]', 'Enter');

  // Wait for AI response
  await expect(page.locator('[data-test="message-assistant"]')).toContainText('Think about');
});
```

---

## RESPONSIVE DESIGN

### Mobile-First Approach

```tsx
// ✅ GOOD: Mobile first, then enhance upscreen sizes
<div className="flex flex-col md:flex-row lg:gap-8">
  {/* On mobile: column, on tablet+: row, on desktop: large gap */}
</div>

// ✅ GOOD: Hide on mobile, show on large screens
<aside className="hidden lg:flex">
  <SessionHistory />
</aside>

// ❌ BAD: Large-first (doesn't work on mobile)
<div className="flex-row md:flex-col">
  {/* Mobile gets row, which is wrong */}
</div>
```

### Breakpoints (from Tailwind v4)

```
sm: 640px
md: 768px
lg: 1024px
xl: 1280px
2xl: 1536px
```

---

## COMMON PATTERNS

### Loading State

```tsx
if (isLoading) {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}
```

### Empty State

```tsx
if (!messages?.length) {
  return (
    <EmptyState
      icon="sentiment_satisfied"
      title="No messages yet"
      description="Start a conversation with the AI tutor"
      action={<button>Start Session</button>}
    />
  );
}
```

### Error State

```tsx
if (error) {
  return (
    <div className="p-4 bg-error/10 border border-error rounded">
      <p className="text-error font-semibold">Error loading sessions</p>
      <p className="text-error text-sm mt-1">{error.message}</p>
    </div>
  );
}
```

---

## DO & DON'T

### ✅ DO

- ✅ Use design tokens (never hardcode colors)
- ✅ Keep components ≤ 200 lines
- ✅ Extract logic into custom hooks
- ✅ Use TanStack Query for server data
- ✅ Use Zustand for UI state
- ✅ Type all props and returns
- ✅ Mobile-first responsive design

### ❌ DON'T

- ❌ Use raw Tailwind classes (text-gray-500, bg-white, etc)
- ❌ Create components > 200 lines
- ❌ Put business logic in components
- ❌ Use useState for server data (use TQ)
- ❌ Write component unit tests
- ❌ Hardcode strings (extract to types or configs)
- ❌ Skip TypeScript strictness

---

## FOLDER-LEVEL RULES

### Feature Folder Structure

Each feature should have:

```
features/[feature]/
├── index.tsx             ← Main page/export
├── types.ts              ← Types specific to feature
├── components/           ← React components
├── hooks/                ← Custom hooks
└── store/                ← Zustand store (optional)
```

### No Cross-Feature Imports

```typescript
// ✅ GOOD
import { useTutoringStore } from '@/features/tutoring/store';

// ❌ BAD: Don't reach across features
import ChatPanel from '@/features/tutoring/components/...';
// (use lib/ instead for shared things)
```

---

## TROUBLESHOOTING

**Q: Component re-renders too often**
A: Check you're using useShallow() for Zustand selectors

**Q: API data not updating**
A: Use `queryClient.invalidateQueries()` after mutations

**Q: Tailwind classes not applying**
A: Ensure you're using design tokens. Check tailwind.config.ts

**Q: TypeScript errors on Props**
A: Define interface and use readonly for immutable props

---

## NEXT STEPS

1. Read `AGENTS.md` (root) for universal rules
2. Read tool-specific file: `CLAUDE.md` or `GEMINI.md`
3. Start building components (keep ≤ 200 lines)
4. Use TanStack Query for data, Zustand for UI state
5. Commit with "Co-Authored-By: [Model]" footer

---

**Last updated:** 2026-03-17
**Tech Stack:** React 19.2, Vite 7.3, TanStack Query 5.90, Zustand 5.0, Tailwind v4
