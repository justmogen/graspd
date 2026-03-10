# Graspd Tutoring — Design Review

**Updated:** June 2025
**Status:** Living document — reflects what is built and what's next

---

## 0. Design Philosophy

Graspd's tutoring experience blends pedagogical research from three education systems:

| System        | Principle                                       | How It Manifests                                                                          |
| ------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **Finland**   | Student agency, curiosity-driven learning       | Students initiate all conversations — no auto-sent fake messages. Warm, inviting tone.    |
| **Singapore** | Mastery progression, clear objectives           | Structured topic tree, substrand-scoped sessions, step-by-step guidance prompts.          |
| **Kenya CBC** | Competency-based, values, real-world connection | Subjects, strands, and sub-strands follow CBC curriculum. Content tied to Kenyan context. |

**Key design decisions:**

- **No fake seed messages**: We never put words in the student's mouth. When they select a topic, a local AI welcome is shown (not a RAG call), and the student initiates the real conversation.
- **Subject-level sessions**: Clicking a subject opens a general subject session — not just a default screen. Students can ask broad questions before picking specific substrands.
- **Session persistence**: All sessions stay open (no auto-close on unmount). Students can return and resume.

---

## 1. What's Built & Working

### Backend

| Feature                                                             | Status | Files                                                              |
| ------------------------------------------------------------------- | ------ | ------------------------------------------------------------------ |
| **Session CRUD**                                                    | done   | `session.service.ts`, `session.controller.ts`, `session.routes.ts` |
| **findOrCreate** — subject-level + substrand-level sessions         | done   | `session.service.ts`                                               |
| **Conversation messages** — save & retrieve                         | done   | `conversation.service.ts`, `conversation.controller.ts`            |
| **RAG /ask** — streaming Socratic tutor                             | done   | `rag.controller.ts`                                                |
| **Conversation persistence** — fire-and-forget save after streaming | done   | `rag.controller.ts → saveExchange`                                 |
| **Topic tree** — GET /rag/topics returns strands + sub-strands      | done   | `topics.controller.ts`                                             |
| **Session ownership** — all queries scoped to userId                | done   | Both services                                                      |

**Routes:**

```
POST   /api/sessions              → create session (requires auth)
POST   /api/sessions/start        → findOrCreate session (deduplicates)
GET    /api/sessions              → list sessions (cursor pagination)
GET    /api/sessions/:id          → get one session
PATCH  /api/sessions/:id          → update title / topic / end session
GET    /api/sessions/:id/messages → conversation history
POST   /api/rag/ask               → streaming Socratic tutor (auth optional)
GET    /api/rag/topics             → strand/sub-strand tree
```

### Frontend

| Feature                                                                    | Status | Files                                           |
| -------------------------------------------------------------------------- | ------ | ----------------------------------------------- |
| **Session configurator** — mode + subject selection → navigate to tutoring | done   | `sessionConfigurator/`                          |
| **Tutoring page** — sidebar topics, chat panel, streaming                  | done   | `features/tutoring/`                            |
| **Subject-level sessions** — clicking a subject opens/resumes a session    | done   | `tutoring-store.ts → selectSubject()`           |
| **Substrand sessions** — topic-scoped with AI welcome (no fake seed)       | done   | `tutoring-store.ts → selectTopic()`             |
| **Per-subject welcome content** — creative taglines, tips, suggestions     | done   | `data.ts → SUBJECT_WELCOMES`                    |
| **Zustand stores** — session config + tutoring state                       | done   | `useSessionConfigStore.ts`, `tutoring-store.ts` |
| **Streaming via native fetch**                                             | done   | `apiStream` in `api-client.ts`                  |

### Data Flow: Session → Tutoring → RAG

```
Session Config (Zustand)
  → Navigate to /tutoring?subject=Y&mode=Z

Tutoring Page mounts
  → selectSubject(subject) creates subject-level session via POST /sessions/start
  → If existing session found: restore messages from GET /sessions/:id/messages
  → If new session: show per-subject welcome state (no API call)

User clicks a sub-strand in sidebar
  → selectTopic() → POST /sessions/start { subject, subStrandId, subStrandLabel }
  → If existing session: restore DB messages
  → If new session: show local AI welcome message (topic intro + suggestions)
  → Student initiates first real message → POST /api/rag/ask
  → Stream response tokens into chat
  → After stream: saveExchange(sessionId, user, assistant, meta)

User clicks subject name (while in substrand)
  → selectSubject() → clears substrand, finds/creates subject-level session
  → Restores prior subject-level messages if any
```

---

## 2. Page Layout — Three-Panel Design

### Left Panel: Subject Sidebar (`subject-sidebar.tsx`)

- **Subject selector**: Horizontal tabs to switch between CBC subjects
- **Topic tree**: Strands → sub-strands, loaded from `GET /rag/topics`
- **Clicking a subject**: Calls `selectSubject()` → opens subject-level session
- **Clicking a sub-strand**: Calls `selectTopic()` → opens substrand-scoped session
- Hidden on mobile (`hidden lg:flex`)

### Center Panel: Chat (`chat-panel.tsx`)

**Three states:**

1. **Subject-level welcome** (no substrand, no messages):
   - Subject icon, name, tagline
   - Subject-specific description and sidebar tip
   - 3 creative suggestion cards (per-subject from `SUBJECT_WELCOMES`)
   - Example: Mathematics → "Numbers tell stories. Let's decode them together."

2. **Substrand AI welcome** (substrand selected, new session):
   - Local assistant message: topic name, guided action prompts
   - "Explain this to me", "Give me practice questions", "Quiz me"
   - Not saved to DB — ephemeral welcome that sets context

3. **Active conversation** (messages exist):
   - Scrollable message thread with auto-scroll
   - Markdown rendering in assistant messages
   - Typing indicator during streaming
   - Floating input bar at bottom

### Right Panel: Learning Path (`learning-path-sidebar.tsx`)

**Current state**: Static demo data — mastery ring + learning path steps

**Future vision** (next iterations):

- Real-time mastery ring from student progress API
- Learning path steps auto-generated from topic tree completion
- Session info: duration, messages exchanged, topics covered
- "Related topics" recommendations
- Hidden on screens < xl width

---

## 3. Session Architecture

### Two Session Scopes

| Scope               | `activeSubStrandId`  | Use Case                                  |
| ------------------- | -------------------- | ----------------------------------------- |
| **Subject-level**   | `NULL`               | General questions about the whole subject |
| **Substrand-level** | Set to sub-strand ID | Focused topic discussions                 |

### findOrCreate Logic (`session.service.ts`)

```
POST /api/sessions/start { mode, subject, subStrandId?, subStrandLabel? }

→ Find: SELECT * FROM student_sessions
    WHERE userId = ? AND subject = ? AND endedAt IS NULL
    AND (subStrandId ? activeSubStrandId = ? : activeSubStrandId IS NULL)
    ORDER BY createdAt DESC LIMIT 1

→ Found? Return existing session (created: false)
→ Not found? Create new session (created: true)
```

This deduplication means:

- Multiple visits to the same substrand resume the same session
- Subject-level sessions are separate from substrand sessions
- Each subject can have one active subject-level session and multiple substrand sessions

### Session Fields

| Field                 | Type       | Notes                                                      |
| --------------------- | ---------- | ---------------------------------------------------------- |
| id                    | UUID       | Primary key                                                |
| userId                | UUID       | FK to auth.users                                           |
| mode                  | enum       | 'deep_dive' \| 'quickfire'                                 |
| grade                 | int        | Student's grade level                                      |
| subject               | string     | CBC subject identifier                                     |
| title                 | string     | Auto-generated: "{topic} — {mode}" or "{subject} — {mode}" |
| activeSubStrandId     | string?    | Null for subject-level sessions                            |
| activeSubStrandLabel  | string?    | Human-readable topic name                                  |
| endedAt               | timestamp? | Null = active session                                      |
| createdAt / updatedAt | timestamp  | Auto-managed                                               |

---

## 4. Chat Interaction Design

### No Auto-Sent Seed Messages

Previously, clicking a substrand auto-sent a fake user message ("I'd like to learn about X") and triggered a RAG response. This was removed because:

1. **Authenticity**: Students should own all their messages
2. **Agency**: Let students decide how to enter a topic (Finland principle)
3. **Efficiency**: Avoids unnecessary RAG calls when students might just be browsing
4. **UX honesty**: No messages pretending to be from the student

### Current Flow

1. Student selects topic → local AI welcome shown instantly (no API call)
2. Welcome includes guided prompts: "Explain this", "Practice questions", "Quiz me"
3. Student types or clicks a suggestion → first real message sent to RAG
4. RAG has full context: subject, grade, strand label, conversation history
5. Exchange persisted to DB after streaming completes

### Message History

- Last 10 messages sent as `history` parameter to RAG for context
- The local AI welcome message IS included in history (gives AI context that it already greeted the student)
- Only real exchanges (user query + AI response) are persisted to DB

<!--
## 5. Per-Subject Welcome Content

Each subject has creative, education-research-inspired content in `data.ts`:

| Subject | Tagline |
|---------|---------|
| Mathematics | "Numbers tell stories. Let's decode them together." |
| Integrated Science | "Every 'why?' leads to a discovery." |
| English | "Words are tools of power. Let's sharpen yours." |
| Kiswahili | "Lugha yetu, utamaduni wetu — tuanze safari." |
| Social Studies | "Understanding our world starts with understanding its people." |
| Agriculture & Nutrition | "From seed to harvest — the science of sustaining life." |
| Creative Arts & Sports | "Create. Express. Perform. Your imagination, unleashed." |
| Pre-Technical Studies | "Design it. Build it. Solve real problems." |
| CRE | "Faith, values, and the big questions of life." |

Each subject also has:
- A description paragraph
- A sidebar tip ("Pick a specific topic from the sidebar for focused tutoring")
- 3 suggestion cards with subject-specific prompts and Material Symbols icons

--- -->

## 6. Not Yet Built — Deferred to Future Iterations

| Feature                               | Why Deferred                                           |
| ------------------------------------- | ------------------------------------------------------ |
| Right sidebar with real progress data | Needs student progress tracking API                    |
| Session summarization on close        | Requires background job + LLM call                     |
| Message intent tagging UI (badges)    | Metadata saved; UI design pending                      |
| KaTeX math rendering                  | Install + integrate later                              |
| Sub-strand progress/status icons      | Needs session-per-topic aggregation                    |
| Grade-adaptive UI (font size, tone)   | Prompt builder handles grade vocab; UI theming pending |
| Mobile sidebar (bottom drawer)        | Polish phase — sidebar hidden on mobile currently      |
| Teacher role / locked sub-strands     | Separate feature scope                                 |
| "Resume or start new" session flow    | Handled by findOrCreate for now                        |

---

## 7. Recommended Next Steps (in order)

1. **Right panel v1** — Replace demo data with real session context (current topic, time elapsed, message count)
2. **Session listing by sub-strand** — `GET /api/sessions?subStrandId=X` for history panel
3. **KaTeX rendering** — `react-katex` for math subjects
4. **Mobile sidebar** — Bottom sheet / drawer for topic selection on small screens
5. **Student progress API** — Track mastery per strand, power the right panel mastery ring
6. **Session summary generation** — Background job on session end, store in `sessions.summary`
