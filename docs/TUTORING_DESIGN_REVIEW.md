# Graspd Tutoring — Design Review

**Updated:** March 8, 2026
**Status:** Living document — reflects what is built and what's next

---

## 1. What's Built & Working

### Backend

| Feature                                                                                   | Status | Files                                                              |
| ----------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------ |
| **Session CRUD**                                                                          | done   | `session.service.ts`, `session.controller.ts`, `session.routes.ts` |
| **Conversation messages** — save & retrieve                                               | done   | `conversation.service.ts`, `conversation.controller.ts`            |
| **RAG /ask** — streaming Socratic tutor                                                   | done   | `rag.controller.ts`                                                |
| **Lazy session creation** — `/ask` auto-creates a session if authed user has no sessionId | done   | `rag.controller.ts`                                                |
| **Conversation persistence** — fire-and-forget save after streaming completes             | done   | `rag.controller.ts` → `saveExchange`                               |
| **Topic tree** — GET /rag/topics returns strands + sub-strands from ingested curriculum   | done   | `topics.controller.ts`                                             |
| **Session ownership** — all queries scoped to `userId`                                    | done   | Both services                                                      |

**Routes:**

```
POST   /api/sessions            → create session (requires auth)
GET    /api/sessions            → list sessions (cursor pagination)
GET    /api/sessions/:id        → get one session
PATCH  /api/sessions/:id        → update title / topic / end session
GET    /api/sessions/:id/messages → conversation history
POST   /api/rag/ask             → streaming Socratic tutor (auth optional)
GET    /api/rag/topics           → strand/sub-strand tree
```

### Frontend

| Feature                                                                                    | Status | Files                                           |
| ------------------------------------------------------------------------------------------ | ------ | ----------------------------------------------- |
| **Session configurator** — mode + subject selection → createSession → navigate to tutoring | done   | `sessionConfigurator/`                          |
| **Tutoring page** — sidebar topics, chat panel, streaming                                  | done   | `features/tutoring/`                            |
| **Zustand stores** — session config + tutoring state                                       | done   | `useSessionConfigStore.ts`, `tutoring-store.ts` |
| **Axios + auth interceptor**                                                               | done   | `api-client.ts`                                 |
| **Session API wrappers**                                                                   | done   | `session-api.ts`                                |
| **TanStack Query hooks** — session history, topics                                         | done   | `use-session-history.ts`, `use-topics.ts`       |
| **Streaming via native fetch**                                                             | done   | `apiStream` in `api-client.ts`                  |
| **Anonymous fallback** — localStorage persistence when no auth                             | done   | `tutoring-store.ts`                             |

### Data Flow: Session → Tutoring → RAG

```
Session Config (Zustand)
  → POST /api/sessions { mode, subject }
  → Navigate to /tutoring?sessionId=X&subject=Y

Tutoring Page mounts
  → useSessionHistory(sessionId) fetches prior messages
  → useQuery('session', sessionId) restores activeSubStrand
  → Zustand store hydrates from query results

User selects sub-strand
  → PATCH /api/sessions/:id { activeSubStrandId, activeSubStrandLabel }
  → Seed message sent to POST /api/rag/ask { query, grade, subject, sessionId }
  → Stream response tokens into chat
  → After stream completes: saveExchange(sessionId, user, assistant, meta)

User navigates away
  → PATCH /api/sessions/:id { ended: true }
```

---

## 2. Session Model

A session = one bounded conversation (30–90 min). Multiple sessions can exist on the same sub-strand.

```
SubStrand: Prime Numbers
  ├── Session A (Dec 10) — "First introduction"
  ├── Session B (Dec 12) — "Practice problems"
  └── Session C (Dec 15) — "Exam prep review"  ← current
```

**Session fields:** id, userId, mode, grade, subject, title, activeSubStrandId, activeSubStrandLabel, endedAt, createdAt, updatedAt

**Session updates — when and why:**

| Use Case                     | PATCH Body                                    | Where Triggered                     |
| ---------------------------- | --------------------------------------------- | ----------------------------------- |
| Student selects a sub-strand | `{ activeSubStrandId, activeSubStrandLabel }` | `tutoring-store.ts → selectTopic()` |
| Student renames session      | `{ title }`                                   | Future — dashboard or right panel   |
| Student leaves tutoring page | `{ ended: true }`                             | `TutoringPage useEffect cleanup`    |

**Listing sessions:** cursor-based pagination — client sends the last session's ID as `cursor`, server fetches sessions created before that one. No offset counting needed.

---

## 3. Not Yet Built — Deferred to Future Iterations

These items from the original design discussion are intentionally deferred:

| Feature                                                    | Why Deferred                                           |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| Strand introduction / overview mode                        | Needs RAG content for strand-level summaries           |
| Right sidebar context panel (key concepts, session list)   | Depends on session-per-topic listing                   |
| Session summarization on close                             | Requires background job + LLM call                     |
| Message intent tagging UI (question/explanation badges)    | Metadata already saved; UI design pending              |
| Input scaffolding for young students (quick-reply buttons) | UX design pending                                      |
| KaTeX math rendering                                       | Install + integrate later                              |
| Sub-strand progress/status icons                           | Needs session-per-topic aggregation query              |
| "Resume or start new" flow for returning students          | Needs session listing by sub-strand                    |
| Grade-adaptive UI (font size, encouragement frequency)     | Prompt builder handles grade vocab; UI theming pending |
| Mobile right panel (bottom drawer)                         | Polish phase                                           |
| Teacher role / locked sub-strands                          | Separate feature scope                                 |

---

## 4. Recommended Next Steps (in order)

1. **Session listing by sub-strand** — `GET /api/sessions?subStrandId=X` so the right panel can show "My sessions on Prime Numbers"
2. **Right panel v1** — Replace demo data with real session list + key concepts from RAG
3. **Message intent tagging** — Parse `metadata.intent` from conversation messages, render visual badges in chat
4. **KaTeX rendering** — `react-katex` for math subjects
5. **Session summary generation** — Background job on session end, store in `sessions.summary`
