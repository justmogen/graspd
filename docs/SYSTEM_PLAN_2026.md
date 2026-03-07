# Graspd — Full System Plan 2026

---

## 1. Current State Audit

### Backend — What Works

| Component                  | Status | Notes                                                                                  |
| -------------------------- | ------ | -------------------------------------------------------------------------------------- |
| `POST /api/rag/ask`        | ✅     | Streaming, 4 intents, CBC-grounded Socratic AI                                         |
| `GET /api/rag/topics`      | ✅     | Strand/sub-strand tree by grade + subject                                              |
| `synthetic_qa_pairs` table | ✅     | Populated during ingestion; Bloom's-tagged, strand-tagged, question-embedded           |
| Hybrid retrieval           | ✅     | pgvector + FTS + RRF + Cohere rerank; intent-aware bucket weights                      |
| Intent classification      | ✅     | Auto-detects tutoring / exam_practice / explanation / check_work per message           |
| `promptBuilder.ts`         | ✅     | Dynamic system prompts; CBC-grounded; Kenyan context enforced; anti-cramming guardrail |
| Admin ingestion pipeline   | ✅     | multer → Supabase Storage → parse → chunk → caption → embed → QA generate              |
| `qaGenerator.ts`           | ✅     | Generates 3 Bloom's-levelled QA pairs per chunk, embeds questions for deduplication    |

### Backend — What Is Missing

- **No endpoint for `synthetic_qa_pairs`** — the table is full but nothing serves its questions to the frontend
- **No answer evaluation endpoint** — no way to score a student answer against `idealAnswer` server-side
- **No session table** — nothing persists a student session, its mode, its parameters, or its anchors
- **No student profile table** — grade is sent per-request from the frontend; nothing persists server-side
- **Configurator parameters are ignored** — difficulty, question count, topic scope currently have zero effect on retrieval
- **No exam generation endpoint** — Mock Exam mode has no dedicated route

### Frontend Tutoring — What Works

| Component                      | Status | Notes                                                               |
| ------------------------------ | ------ | ------------------------------------------------------------------- |
| `TutoringPage` 3-column layout | ✅     | SubjectSidebar + ChatPanel + LearningPathSidebar                    |
| `tutoring-store.ts`            | ✅     | Zustand; streaming; history management; topic seeding               |
| `SubjectSidebar`               | ✅     | Subject list + API-driven topic tree accordion                      |
| `ChatPanel` + token streaming  | ✅     | Token-by-token rendering; auto-scroll; empty state with suggestions |
| `use-topics.ts`                | ✅     | TanStack Query → `GET /api/rag/topics`; 5-minute stale time         |

### Frontend Tutoring — What Is Wrong / Missing

- **`LearningPathSidebar` is entirely fake** — wired to `DEMO_MASTERY = 75%` and `DEMO_LEARNING_PATH` (hardcoded static data). Needs full replacement.
- **Grade hardcoded to 7** in the tutoring store default — must be read from `useOnboardingStore`.
- **Configurator is disconnected** — completing the configurator does not navigate to any session page. The handoff does not exist.
- **No Quickfire page** — does not exist anywhere in the codebase.
- **No Mock Exam page** — does not exist anywhere in the codebase.
- **No Dashboard page** — does not exist. Students land directly on tutoring after auth.
- **Auth headers not wired** — `apiStream` has TODO comments; requests go unauthenticated.
- **Intent header ignored** — backend sends `X-Graspd-Intent` on every response; frontend never reads it.
- **No concept footprint, no anchors, no exit probe, no hint mechanism**.

---

## 2. Design Principles (Non-Negotiable)

**1. No progress bars on knowledge.**
Progress bars measure time and coverage, not understanding. A student can spend 45 minutes in a deep dive, receive Socratic responses they half-comprehended, and leave with a "100% complete" badge. This is the exact failure mode we are designing against. We track _demonstrated reasoning_, not _topic coverage_.

**2. Bloom's Taxonomy drives difficulty — not a 0–100 slider.**
The configurator's existing difficulty slider is meaningless. Bloom's six cognitive levels (Remember → Understand → Apply → Analyze → Evaluate → Create) are grade-calibrated and semantically grounded. Grade 4 defaults to levels 1–2. Grade 7 defaults to levels 2–3. The configurator lets a student shift the target band, not drag a number.

**3. Spaced revisit over checklists.**
The system surfaces prior _anchors_ — timestamped moments where a student demonstrated correct reasoning — after a few days, not because a sub-strand is "unfinished." The question is never "did you complete this?" It is always "do you still understand this?"

**4. CBC Socratic method is the default mode.**
In tutoring, the AI never gives the final answer on the first exchange. It probes with a question. It leads the student to reason their way to the answer. This is enforced in `promptBuilder.ts` and is a hard constraint, not a preference.

**5. Kenyan context always.**
All examples use hyper-local Kenyan references — ugali, matatu, shamba, sokoni, M-Pesa, county fair, Lake Victoria. This is enforced in the system prompt. No Western examples, ever.

**6. Anti-cramming above all.**
The system exists to build understanding, not to help students memorize correct answers. The `tutoring` intent guardrail, the Socratic method, the exit probe, and the anchor concept all exist to serve this one principle.

---

## 3. The Three Session Modes

### Mode A — Deep Dive (Tutoring)

The only non-test mode. The AI acts as a Socratic tutor grounded in the student's CBC curriculum. Intent auto-switches per message — a student can say "just explain it" and the backend shifts to `explanation` mode mid-conversation, or "check my answer:" and it shifts to `check_work`. No manual mode switching UI required.

**What the configurator collects for this mode:**

- Subject (required)
- Topic / sub-strand (optional — drawn from `GET /api/rag/topics`; if omitted, AI picks based on what is least recently anchored)

**What the session page shows:**

- Center: full streaming chat panel
- Left: subject + topic tree (existing SubjectSidebar, unchanged)
- Right: Concept Footprint Panel (replaces LearningPathSidebar — see Section 5)

**Session lifecycle additions:**

- **"I'm stuck" button** — injects a hint-request into the conversation without the student having to phrase it
- **Exit probe** — when the student ends the session, the AI asks one final teach-back question: _"Before you go, explain [core concept] as if you're teaching me."_ The student can skip. If they answer well, it becomes an anchor.
- **Concept footprint updates** live during the session — each sub-strand touched in conversation appears in the right panel

---

### Mode B — Quickfire

A timed drill of questions drawn from `synthetic_qa_pairs`. Served one at a time. Evaluated immediately after each answer. Ends with a structured review screen.

**What the configurator collects for this mode:**

- Subject (required)
- Topic / sub-strand (optional — narrows the question pool; default is full subject)
- Number of questions: 10 / 20 / 30
- Challenge level: Recall / Apply / Analyze (maps to Bloom's 1–2 / 3 / 4–5)
- Soft 15-minute timer (visual only, not a hard stop)

**Intelligent question selection (not random):**

1. Pull from `synthetic_qa_pairs` filtered by grade + subject + optional strand
2. Apply Bloom's level filter from configurator
3. Exclude questions seen in the last 7 days (requires `quickfire_attempts` history in DB)
4. If pool is smaller than the requested count, expand to adjacent Bloom's levels
5. Shuffle and serve

**Per-question flow:**

- Question shown on a clean card
- Student types their answer in a multi-line input
- "Submit Answer" calls `POST /api/rag/evaluate-answer`
- Rubric verdict appears inline (Exceeds / Meets / Approaches / Below Expectations)
- One-line AI feedback + specific gap identified
- "Next Question" button appears

**Review screen (after all questions):**

- All questions listed with student answer, AI verdict badge, feedback line
- "What you struggled with" — aggregated gaps from all verdicts
- Two CTAs: "Try Another Quickfire" | "Deep dive into [weakest topic]" (pre-fills configurator)

---

### Mode C — KNEC Mock Exam

A full simulated exam paper, timed, rubric-graded at the end. Different from Quickfire in three ways: (1) questions are generated from real KNEC-pattern content, not from `synthetic_qa_pairs`; (2) all questions are presented as a single document, not one at a time; (3) evaluation happens at the end, not per-question.

**What the configurator collects:**

- Subject (required)
- Grade (auto from profile, shown read-only)
- Question intensity: Standard / Advanced (Bloom's 3–4 / 4–6)
- Time acknowledgement: checkbox confirming 2 hours are available

**Session page:**

- Prominent countdown timer (2 hours; hard warning at 30 minutes remaining)
- Exam paper rendered as a structured document with numbered questions
- Student types answers per question in expanding text areas
- "Submit Exam" button with a confirmation modal (irreversible)
- Post-submission: "Marking in progress…" state, then full marked paper

**Key design constraint:**
Questions are AI-generated fresh each time from `knec_exam` and `knec_scoring_guide` chunks — they follow KNEC patterns but are never verbatim reproductions of past papers. This is enforced in `promptBuilder.ts`.

---

## 4. New Backend Endpoints Required

### `GET /api/rag/questions`

Serves questions from `synthetic_qa_pairs` for Quickfire mode. Does **not** return `idealAnswer` in the response — that field is kept server-side and used only by the evaluation endpoint.

```
Query params:
  grade        number    required
  subject      string    required
  strand?      string    optional
  subStrand?   string    optional
  bloomsMin?   number    1–6, default 2
  bloomsMax?   number    1–6, default 4
  limit?       number    default 20, max 50
  excludeIds?  string    comma-separated UUIDs of recently-seen questions
```

Response shape: `{ questions: [{ id, question, strand, subStrand, bloomsLevel, contentType }], count }`

---

### `POST /api/rag/evaluate-answer`

Scores a student's answer. One LLM call, not streamed. Fetches `idealAnswer` from DB by `questionId` server-side — the client never sees the ideal answer.

```json
Request:
{
  "questionId": "uuid",
  "studentAnswer": "string (max 2000 chars)",
  "grade": 7,
  "subject": "mathematics"
}

Response:
{
  "rubricLevel": "Meets Expectations",
  "feedbackLine": "You correctly identified the formula but missed the units.",
  "gapIdentified": "Unit conversion in ratio problems",
  "bloomsAchieved": 2,
  "bloomsTarget": 3
}
```

---

### `POST /api/rag/sessions`

Creates a session record when a student starts any mode. Returns a `sessionId` used by subsequent anchor + attempt calls.

```json
Request:
{
  "mode": "quickfire" | "deep_dive" | "mock_exam",
  "grade": 7,
  "subject": "mathematics",
  "subStrand": "string | null",
  "questionCount": 20,
  "bloomsMin": 2,
  "bloomsMax": 4
}

Response: { "sessionId": "uuid", "createdAt": "iso-timestamp" }
```

---

### `POST /api/rag/sessions/:id/anchor`

Records a moment of demonstrated understanding. Called by the frontend when the AI's Socratic probe is answered correctly, or when the exit probe is completed.

```json
Request:
{
  "subStrand": "food_chains",
  "subStrandLabel": "Food Chains and Food Webs",
  "anchorNote": "Correctly explained energy flow using the shamba ecosystem example",
  "messageIndex": 14
}
```

---

### `GET /api/rag/anchors`

Returns a student's concept footprint — all anchors across sessions, for the dashboard and the ConceptFootprintPanel.

```
Query: grade?, subject?, limit? (default 20)
Response: { anchors: [{ id, subStrand, subStrandLabel, anchorNote, sessionId, createdAt }] }
```

---

### `POST /api/rag/generate-exam`

Generates a complete KNEC-style exam paper. One LLM call using `retrieveContext` with `contentTypes: ['knec_exam', 'knec_scoring_guide']`. Returns markdown.

```json
Request:
{
  "grade": 7,
  "subject": "mathematics",
  "questionIntensity": "standard" | "advanced",
  "sessionId": "uuid"
}

Response: { "examMarkdown": "string" }
```

---

## 5. New DB Tables Required

### `student_sessions`

Tracks every session a student starts across all three modes.

| Column           | Type               | Notes                                  |
| ---------------- | ------------------ | -------------------------------------- |
| `id`             | uuid PK            |                                        |
| `student_id`     | uuid nullable      | Supabase auth user ID; null during dev |
| `mode`           | enum               | quickfire, deep_dive, mock_exam        |
| `grade`          | int                |                                        |
| `subject`        | subject_enum       |                                        |
| `sub_strand`     | text nullable      | Pre-selected topic from configurator   |
| `blooms_min`     | int nullable       | Quickfire / Mock only                  |
| `blooms_max`     | int nullable       |                                        |
| `question_count` | int nullable       | Quickfire only                         |
| `started_at`     | timestamp          |                                        |
| `ended_at`       | timestamp nullable |                                        |

### `session_anchors`

Records moments of demonstrated understanding within a session.

| Column             | Type                       | Notes                                                       |
| ------------------ | -------------------------- | ----------------------------------------------------------- |
| `id`               | uuid PK                    |                                                             |
| `session_id`       | uuid FK → student_sessions |                                                             |
| `sub_strand`       | text                       |                                                             |
| `sub_strand_label` | text                       |                                                             |
| `anchor_note`      | text                       | AI-summarised description of the understanding demonstrated |
| `message_index`    | int                        | Position in conversation where anchor was recorded          |
| `created_at`       | timestamp                  |                                                             |

### `quickfire_attempts`

Stores each question attempt within a Quickfire session.

| Column            | Type                         | Notes                                    |
| ----------------- | ---------------------------- | ---------------------------------------- |
| `id`              | uuid PK                      |                                          |
| `session_id`      | uuid FK → student_sessions   |                                          |
| `qa_pair_id`      | uuid FK → synthetic_qa_pairs | Links to original question               |
| `student_answer`  | text                         |                                          |
| `rubric_level`    | text                         | Exceeds / Meets / Approaches / Below     |
| `gap_identified`  | text                         |                                          |
| `feedback_line`   | text                         |                                          |
| `blooms_achieved` | int                          |                                          |
| `created_at`      | timestamp                    | Used for "seen in last 7 days" exclusion |

---

## 6. Frontend Build Plan

### Phase 1 — Wire What Already Exists

**Goal:** make the tutoring page fully functional end-to-end before building new pages.

- Read grade from `useOnboardingStore` (already exists) instead of hardcoding `7` in tutoring store
- Uncomment Supabase token injection in `apiStream` once auth is confirmed
- Read `X-Graspd-Intent` response header; show a subtle pill in the chat UI ("Socratic", "Explaining", "Checking work") — this gives the student visibility into what mode the AI is operating in and makes intent switching feel intentional
- Wire the configurator "Initialize" button to navigate to the correct route (`/tutoring`, `/quickfire`, `/mock-exam`) passing subject, grade, topic, and mode-specific params as route search params
- Tutoring store reads those params on mount and seeds the session accordingly

### Phase 2 — Replace LearningPathSidebar with ConceptFootprintPanel

**Goal:** remove all fake data from the tutoring page; replace the progress model with the anchor model.

The new right panel shows:

- **This session** — sub-strands touched in the current conversation as small interactive nodes. A node gains a glow when the student demonstrates understanding (anchor recorded).
- **Recent anchors** — a vertical feed of the last 5 anchors across all sessions: `"Tuesday · Food Chains · Explained energy transfer using the shamba ecosystem"` — timestamped, subject-tagged, no percentages.
- **Spaced revisit suggestion** — one passive suggestion: _"You haven't touched Ratio Problems in 6 days."_ One tap pre-fills the configurator.

Data sources:

- In-session footprint: local Zustand state (no backend call needed)
- Recent anchors + spaced suggestion: `GET /api/rag/anchors` (Phase 2 backend)

### Phase 3 — Quickfire Page

**Route:** `/quickfire`

New feature folder: `frontend/src/features/quickfire/`

Structure:

```
quickfire/
  store/  useQuickfireStore.ts
  hooks/  useQuestions.ts · useEvaluateAnswer.ts
  api/    quickfire.api.ts
  components/
    question-card.tsx       — styled question display with Bloom's pill
    answer-input.tsx        — multi-line text input, not a chat input
    verdict-card.tsx        — rubric badge + feedback line + gap
    review-screen.tsx       — post-session summary
  index.tsx                 — page orchestrator
```

The store manages: question queue, current index, student answers, evaluation results, timer state.

### Phase 4 — Dashboard Page

**Route:** `/dashboard`

**Job:** orientation between sessions. Answer: _Where was I? What do I do next?_

Sections:

- **Greeting strip** — student name from onboarding profile, current date
- **Resume card** — last session (mode, subject, topic, when) with a "Resume" button that pre-fills the configurator
- **Subject overview grid** — one card per subject; each card shows a mini concept footprint (dots representing recent anchors, no percentage)
- **Anchor feed** — last 5 anchors across all subjects as timestamped pills
- **Spaced revisit card** — AI suggestion for what to return to, based on anchor recency
- **"Start New Session" CTA** — primary action; opens configurator

The dashboard deliberately has no overall mastery score, no streak counter, no leaderboard.

### Phase 5 — Mock Exam Page

**Route:** `/mock-exam`

New feature folder: `frontend/src/features/mockExam/`

The exam paper is rendered as a document, not a chat. Questions are numbered and separated. Each has an expanding text area for the student's answer. A hard countdown timer sits in the top-right corner. Submission opens a confirmation modal. Post-submission triggers batch evaluation.

### Phase 6 — Concept Footprint Visualization (Polish)

Once session anchors are persisted in the backend, the subject cards on the dashboard and the right panel in tutoring get a richer visualization: a simple force-directed constellation where nodes are sub-strands, node size reflects anchor count, and node brightness reflects recency. Clicking a node shows the anchor history for that sub-strand + a shortcut to start a Deep Dive session on it.

---

## 7. Connection Architecture

```
Student
  │
  ├─[First visit]──► Onboarding ──────────────────── useOnboardingStore
  │
  ▼
Dashboard ──────────────────────────────────────────► GET /api/rag/anchors
  │                                                    GET /api/rag/sessions (history)
  │
  ▼
Session Configurator
  │  (subject · grade · mode · topic · bloom level · question count)
  │
  ├──[Deep Dive]────► /tutoring ──────────────────────► POST /api/rag/ask (stream)
  │                      │                               GET /api/rag/topics
  │                      └─[anchor recorded]────────────► POST /api/rag/sessions/:id/anchor
  │
  ├──[Quickfire]───► /quickfire ──────────────────────► GET /api/rag/questions
  │                      │                               POST /api/rag/sessions
  │                      └─[per answer]─────────────────► POST /api/rag/evaluate-answer
  │
  └──[Mock Exam]───► /mock-exam ──────────────────────► POST /api/rag/generate-exam
                         │                               POST /api/rag/sessions
                         └─[on submit]──────────────────► POST /api/rag/evaluate-answer (batch)
```

---

## 8. Recommended Build Sequence

| Step | What                                                                          | Why                                              |
| ---- | ----------------------------------------------------------------------------- | ------------------------------------------------ |
| 1    | DB migration: add `student_sessions`, `session_anchors`, `quickfire_attempts` | Foundation for all session-aware features        |
| 2    | Backend: `GET /api/rag/questions`                                             | Simplest new endpoint; serves existing data      |
| 3    | Backend: `POST /api/rag/evaluate-answer`                                      | Single LLM call; unblocks Quickfire + Check Work |
| 4    | Frontend: Fix tutoring page (grade from profile, configurator handoff)        | Fixes the most visible existing bug              |
| 5    | Frontend: Replace `LearningPathSidebar` with `ConceptFootprintPanel`          | Removes all fake data                            |
| 6    | Frontend: Quickfire page (new route, store, hooks)                            | Uses the new endpoints above                     |
| 7    | Backend: `POST /api/rag/sessions` + anchor endpoint                           | Enables concept footprint persistence            |
| 8    | Frontend: Dashboard page                                                      | Needs session history + anchors from backend     |
| 9    | Backend: `POST /api/rag/generate-exam`                                        | Longest backend build                            |
| 10   | Frontend: Mock Exam page                                                      | Depends on generate-exam                         |
| 11   | Frontend: Concept constellation visualization                                 | Polish; Phase 6                                  |

---

## 9. Dashboard Appearance — Image Generation Prompt

```
A sleek, dark-mode student learning dashboard for a Kenyan CBC AI tutoring app called Graspd.
Deep navy and charcoal background (#0f0f14) with subtle indigo-to-purple gradient glow accents.
Glassmorphism card panels with frosted-glass borders and soft inner shadows.

Top section: warm greeting "Good afternoon, learner" in bold white with a subtle gradient divider.

Left side: a 2x2 grid of subject cards — Mathematics (blue), Integrated Science (green),
Kiswahili (coral), English (amber). Each card has a soft glow outline, a subject icon,
and a small cluster of luminous dots representing recent concept anchors (not a bar or ring —
just 6–8 softly glowing dots of varying brightness, some clustered, some dim and distant).

Center: a prominent "Continue where you left off" card showing "Deep Dive · Fractions ·
Mathematics · 2 days ago" with a glowing "Resume" button in indigo with a shimmer effect.

Right panel: a vertical feed labeled "Understanding Anchors" showing timestamped entries
in pill-shaped containers: "Thursday · Kiswahili · Explained noun classes using market-day
examples" — soft text, subtle left-border accent color per subject.

Bottom center: a large "Start New Session" CTA button, wide, with an animated gradient
stroke border cycling indigo → coral → green. Below it, a passive AI suggestion card
with a soft purple glow: "Graspd suggests: revisit Ratio Problems — your last anchor was
6 days ago." Small clock icon, muted text.

Overall: premium, calm, focused. No progress bars. No streaks. No leaderboards.
Inspired by Linear, Vercel, and Raycast dashboard aesthetics.
Clean geometric sans-serif typography. Generous spacing. Ultra-detailed UI mockup,
4K resolution, product design style, dark interface.
```
