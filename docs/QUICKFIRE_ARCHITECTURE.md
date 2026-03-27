# QuickFire Mode - Technical Architecture & Implementation Plan

**Version:** 1.0
**Date:** March 18, 2026
**Status:** Design Review
**Author:** Architecture Team

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Architecture](#system-architecture)
3. [Database Schema](#database-schema)
4. [Backend API Design](#backend-api-design)
5. [Frontend Architecture](#frontend-architecture)
6. [State Management](#state-management)
7. [AI Integration](#ai-integration)
8. [File Structure](#file-structure)
9. [Implementation Phases](#implementation-phases)
10. [Testing Strategy](#testing-strategy)
11. [Security & Performance](#security--performance)

---

## Executive Summary

### Overview

QuickFire is a rapid-fire assessment mode where students answer AI-generated questions within a timed session. The system leverages our existing RAG pipeline to generate contextually relevant questions, provides progressive AI hints, and uses LLM-powered scoring with CBC rubric alignment.

### Key Features

- **Configurable Setup:** Question count and timer configured in sessionConfig before session starts
- **Timed Practice:** Countdown timer from sessionConfig (displayed prominently)
- **Smart Question Generation:** RAG-powered MCQ generation from curriculum chunks
- **Instant Feedback:** AI evaluates and explains each answer immediately after submission
- **Question Navigation:** Full bidirectional navigation with attempt state tracking
- **Visual Question Map:** Grid showing correct (green), incorrect (red), unattempted (gray), flagged (amber) states
- **Progressive Hints System:** Time-based hint unlocking + full solution modal
- **Review Mode:** After completion, review all questions with answers and explanations

### Design Philosophy

- **Glassmorphic UI:** Match existing design system (Post-Neumorphism 2025)
- **Immediate Feedback:** Evaluate each answer instantly with AI explanation (no batch submission)
- **Learn-as-you-go:** Students see correct answers immediately, promoting active learning
- **Performance First:** Pre-generate questions on session start, instant navigation
- **Review-Friendly:** Complete sessions become reviewable study materials

---

## System Architecture

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     Session Configurator                         │
│  [Subject: Math] [Difficulty: Medium] [Timer: 30min] [20 Qs]   │
│  Question count comes from sessionConfig slider                  │
└────────────────────────┬────────────────────────────────────────┘
                         │ Click "Start QuickFire"
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                POST /api/quickfire/sessions                      │
│  • Create quickfire_sessions record                             │
│  • Generate N MCQ questions via RAG (synthetic_qa preferred)    │
│  • Create quickfire_questions batch                             │
│  • Return session + all questions upfront                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                   QuickFire Page Loads                          │
│  • Store questions in Zustand (local state)                     │
│  • Initialize timer countdown                                   │
│  • Display Question 1                                           │
└─────────────────────────────────────────────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
        ▼                                 ▼
┌──────────────────┐            ┌──────────────────┐
│  Request Hints   │            │ Submit Answer    │
│  (AI Generate)   │            │ (Per Question)   │
└────────┬─────────┘            └────────┬─────────┘
         │                               │
         │                               ▼
         │              ┌────────────────────────────┐
         │              │ POST /api/quickfire/       │
         │              │ questions/:id/submit       │
         │              │ • AI evaluates immediately │
         │              │ • Returns correct/incorrect│
         │              │ • Returns explanation      │
         │              │ • Store in DB             │
         │              └────────┬───────────────────┘
         │                       │
         │                       ▼
         │              ┌────────────────────────────┐
         │              │  Show Feedback Card        │
         │              │  ✓ Correct / ✗ Wrong      │
         │              │  + AI Explanation          │
         │              │  [Next Question]           │
         │              └────────┬───────────────────┘
         │                       │
         └───────────────────────┴───────────────────┐
                                                     │
                     Navigate to next question...    │
                                                     │
                     All answered OR timer expires   │
                                                     ▼
┌─────────────────────────────────────────────────────────────────┐
│              Session Complete - Show Results                    │
│  • Calculate: X correct / Y total                               │
│  • Show: # correct, # wrong, # skipped                          │
│  • [Review Quiz] button → navigate back to Q1 in review mode   │
│  • [Try New Quiz] button → new session with fresh questions    │
└─────────────────────────────────────────────────────────────────┘
```

### Architecture Principles

1. **Eager Loading:** All questions generated at session start (avoid mid-session latency)
2. **Immediate Feedback:** Each answer evaluated instantly with AI explanation (MCQ only)
3. **Resilient State:** Answers and feedback persisted in DB, survives page refresh
4. **Review-Driven Learning:** Completed sessions become study materials
5. **RAG Integration:** Leverage existing retriever/reranker for question generation
6. **Fresh Questions:** Each new session generates random questions (even for same subject/difficulty)

---

## Database Schema

### New Tables

#### 1. `quickfire_sessions`

Tracks QuickFire session lifecycle.

```sql
CREATE TABLE quickfire_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Session Config (from sessionConfig store)
  subject TEXT NOT NULL,
  grade INTEGER NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  timer_minutes INTEGER NOT NULL CHECK (timer_minutes > 0),
  question_count INTEGER NOT NULL DEFAULT 15,

  -- Session Lifecycle
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'abandoned', 'timed_out')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  time_spent_seconds INTEGER, -- Actual time taken

  -- Scoring Results (populated on submit)
  score_percentage NUMERIC(5,2), -- 0.00 - 100.00
  total_marks INTEGER,
  earned_marks NUMERIC(6,2),

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_quickfire_sessions_user_id ON quickfire_sessions(user_id);
CREATE INDEX idx_quickfire_sessions_status ON quickfire_sessions(status);
CREATE INDEX idx_quickfire_sessions_subject_grade ON quickfire_sessions(grade, subject);

-- RLS
ALTER TABLE quickfire_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY quickfire_sessions_user_policy ON quickfire_sessions
  FOR ALL USING (auth.uid()::text = user_id);
```

#### 2. `quickfire_questions`

Individual questions in a session with immediate evaluation results.

```sql
CREATE TABLE quickfire_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES quickfire_sessions(id) ON DELETE CASCADE,

  -- Question Content
  question_number INTEGER NOT NULL, -- 1-indexed display order
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice'
    CHECK (question_type IN ('multiple_choice')),

  -- Multiple Choice Options (JSON array of objects)
  options JSONB NOT NULL, -- [{ "id": "A", "text": "6 hours" }, ...]
  correct_answer TEXT NOT NULL, -- "A", "B", "C", "D"

  -- Question Metadata
  marks INTEGER NOT NULL DEFAULT 5,
  bloom_level INTEGER CHECK (bloom_level BETWEEN 1 AND 6),
  sub_strand TEXT,
  source_chunk_id UUID REFERENCES curriculum_chunks(id),

  -- Student Response
  student_answer TEXT, -- "A", "B", "C", "D" or null if unanswered
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  time_spent_seconds INTEGER,

  -- Immediate Evaluation (populated when answered)
  is_correct BOOLEAN, -- true/false, null if unanswered
  ai_explanation TEXT, -- Why answer is correct/incorrect
  evaluated_at TIMESTAMPTZ,

  -- Timestamps
  answered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_quickfire_questions_session ON quickfire_questions(session_id);
CREATE INDEX idx_quickfire_questions_number ON quickfire_questions(session_id, question_number);

-- RLS (inherit from session)
ALTER TABLE quickfire_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY quickfire_questions_user_policy ON quickfire_questions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM quickfire_sessions
      WHERE quickfire_sessions.id = quickfire_questions.session_id
        AND quickfire_sessions.user_id = auth.uid()::text
    )
  );
```

#### 3. `quickfire_hints`

AI-generated hints per question (generated on-demand).

```sql
CREATE TABLE quickfire_hints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES quickfire_questions(id) ON DELETE CASCADE,

  -- Hint Content
  hint_number INTEGER NOT NULL, -- 1, 2, 3
  hint_text TEXT NOT NULL,

  -- Full Solution (only for hint_number = 0, special "solution" record)
  is_solution BOOLEAN NOT NULL DEFAULT FALSE,

  -- Metadata
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(question_id, hint_number)
);

-- Indexes
CREATE INDEX idx_quickfire_hints_question ON quickfire_hints(question_id);

-- RLS
ALTER TABLE quickfire_hints ENABLE ROW LEVEL SECURITY;
CREATE POLICY quickfire_hints_user_policy ON quickfire_hints
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM quickfire_questions q
      JOIN quickfire_sessions s ON s.id = q.session_id
      WHERE q.id = quickfire_hints.question_id
        AND s.user_id = auth.uid()::text
    )
  );
```

#### 4. Session Statistics

Session-level statistics are calculated from `quickfire_questions` aggregates:

```sql
-- Example query to get session stats
SELECT
  session_id,
  COUNT(*) as total_questions,
  COUNT(student_answer) as attempted_questions,
  COUNT(*) FILTER (WHERE student_answer IS NULL) as skipped_questions,
  COUNT(*) FILTER (WHERE is_correct = true) as correct_count,
  COUNT(*) FILTER (WHERE is_correct = false) as incorrect_count,
  SUM(marks) FILTER (WHERE is_correct = true) as earned_marks,
  SUM(marks) as total_marks,
  ROUND((SUM(marks) FILTER (WHERE is_correct = true)::NUMERIC / SUM(marks)) * 100, 2) as score_percentage
FROM quickfire_questions
WHERE session_id = :sessionId
GROUP BY session_id;
```

These stats are computed on-demand and cached in `quickfire_sessions` when session completes.

### Schema Updates to Existing Tables

**No changes required** to existing tables. QuickFire is fully isolated.

---

## Backend API Design

### Base Route: `/api/quickfire`

All endpoints require authentication (`requireAuth` middleware).

---

### 1. **Create QuickFire Session**

**Endpoint:** `POST /api/quickfire/sessions`

**Purpose:** Initialize session and generate all questions upfront.

**Request Body:**

```typescript
{
  difficulty: 'easy' | 'medium' | 'hard',
  timerMinutes: number, // From sessionConfig
  questionCount: number, // From sessionConfig (e.g., 10, 15, 20)
  // Subject & grade fetched server-side from user profile
}
```

**Response:** `201 Created`

```typescript
{
  session: {
    id: string,
    subject: string,
    grade: number,
    difficulty: string,
    timerMinutes: number,
    questionCount: number,
    status: 'in_progress',
    startedAt: string,
    expiresAt: string // startedAt + timerMinutes
  },
  questions: Array<{
    id: string,
    questionNumber: number,
    questionText: string,
    questionType: 'multiple_choice' | 'open_ended',
    options?: Array<{ id: string, text: string }>,
    marks: number,
    bloomLevel?: number,
    subStrand?: string
  }>
}
```

**Business Logic:**

1. Get `userId`, `subject`, `grade` from auth + profile
2. Create `quickfire_sessions` record
3. Generate questions:
   - **Option A (Synthetic QA):** Query existing `synthetic_qa_pairs` table
     - Filter: grade, subject, difficulty (via bloom_level)
     - Random selection: `ORDER BY RANDOM() LIMIT N`
     - **Note:** Each session gets different random questions (even with same subject/difficulty)
   - **Option B (On-Demand AI):** Use RAG + LLM to generate fresh questions
     - Retrieve diverse curriculum chunks
     - Prompt LLM: "Generate {N} questions for Grade {X} {subject}, difficulty {Y}"
     - Parse structured output (question + options + correct answer)
4. Batch insert `quickfire_questions`
5. Return session + questions

**Performance Notes:**

- **Recommended:** Use synthetic_qa_pairs (instant)
- **Fallback:** AI generation if synthetic pool insufficient (<50 questions)
- **Timeout:** 30s max (fail gracefully with fewer questions if needed)

---

### 2. **Get Session Details**

**Endpoint:** `GET /api/quickfire/sessions/:sessionId`

**Response:** `200 OK`

```typescript
{
  session: { /* Same as POST response */ },
  questions: Array<{ /* Same as POST */ }>,
  answers: Record<string, {
    studentAnswer: string | null,
    isFlagged: boolean,
    answeredAt: string | null
  }> // Key: questionId
}
```

**Use Case:** Resume session after page refresh.

---

### 3. **Submit Answer & Get Evaluation**

**Endpoint:** `POST /api/quickfire/questions/:questionId/submit`

**Purpose:** Student submits MCQ answer, AI evaluates immediately and returns feedback.

**Request Body:**

```typescript
{
  studentAnswer: string, // "A", "B", "C", or "D"
  timeSpentSeconds?: number
}
```

**Response:** `200 OK`

```typescript
{
  isCorrect: boolean,
  correctAnswer: string, // Always shown after submission
  explanation: string, // AI-generated explanation of why answer is correct/incorrect
  marks: number,
  earnedMarks: number // Full marks if correct, 0 if incorrect
}
```

**Business Logic:**

1. Validate question belongs to user's session
2. Check if already answered → reject if yes (prevent re-submission)
3. Evaluate answer:
   ```typescript
   const isCorrect = studentAnswer === question.correctAnswer;
   ```
4. Generate AI explanation:
   - Fetch question context (source_chunk if available)
   - Call LLM with prompt:

     ```
     Explain why answer ${correctAnswer} is correct for this Grade ${grade} ${subject} question:

     Question: ${questionText}
     Options: ${options}
     Correct Answer: ${correctAnswer}
     Student Answer: ${studentAnswer}

     Provide a clear, encouraging explanation (2-3 sentences):
     - If correct: Explain the reasoning behind the answer
     - If incorrect: Explain why correct answer is right and why student's choice is wrong

     Use CBC Grade ${grade} vocabulary. Be supportive and educational.
     ```

5. Update `quickfire_questions`:
   ```sql
   UPDATE quickfire_questions SET
     student_answer = :answer,
     answered_at = NOW(),
     time_spent_seconds = :timeSpent,
     is_correct = :isCorrect,
     ai_explanation = :explanation,
     evaluated_at = NOW(),
     updated_at = NOW()
   WHERE id = :questionId
   ```
6. Return evaluation

**Performance:** Target <2s (includes LLM call for explanation)

---

### 4. **Toggle Flag**

**Endpoint:** `PATCH /api/quickfire/questions/:questionId/flag`

**Request Body:**

```typescript
{
  isFlagged: boolean;
}
```

**Response:** `200 OK`

---

### 5. **Generate Hints**

**Endpoint:** `POST /api/quickfire/questions/:questionId/hints`

**Purpose:** AI generates progressive hints on-demand.

**Response:** `200 OK`

```typescript
{
  hints: Array<{
    id: string;
    hintNumber: number; // 1, 2, 3
    hintText: string;
  }>;
}
```

**Business Logic:**

1. Check if hints already exist in `quickfire_hints` → return cached
2. If not, fetch question + context (source_chunk_id)
3. Call LLM with prompt:

   ```
   Generate 3 progressive hints for this question:
   Question: {questionText}
   Options: {options}
   Context: {curriculum_chunk}

   Hint 1: High-level concept reminder
   Hint 2: Point to relevant formula/rule
   Hint 3: Strong nudge toward answer (but don't reveal)

   CBC Grade {X} vocabulary. Socratic style.
   ```

4. Parse LLM response (structured output)
5. Insert 3 records into `quickfire_hints`
6. Return hints

**Caching:** Hints stored permanently (same question in future sessions reuses)

---

### 6. **Get Full Solution**

**Endpoint:** `GET /api/quickfire/questions/:questionId/solution`

**Purpose:** Show complete step-by-step solution.

**Response:** `200 OK`

```typescript
{
  solution: {
    id: string,
    solutionText: string, // Markdown with KaTeX if math
    correctAnswer: string,
    explanation: string
  }
}
```

**Business Logic:**

1. Check `quickfire_hints` for `is_solution = true` record → return if exists
2. If not, generate via LLM:

   ```
   Provide complete step-by-step solution:
   Question: {questionText}
   Correct Answer: {correctAnswer}

   Format:
   1. Identify what's being asked
   2. List relevant formulas/concepts
   3. Step-by-step calculation
   4. Final answer with units

   Use KaTeX for math. CBC Grade {X} aligned.
   ```

3. Store in `quickfire_hints` with `hint_number = 0`, `is_solution = true`
4. Return solution

---

### 7. **Complete Session**

**Endpoint:** `POST /api/quickfire/sessions/:sessionId/complete`

**Purpose:** Mark session as completed (triggered by timer expiry or student finishing all questions).

**Request Body:**

```typescript
{
  timeSpentSeconds: number; // Actual elapsed time
}
```

**Response:** `200 OK`

```typescript
{
  session: {
    id: string,
    status: 'completed',
    completedAt: string,
    timeSpentSeconds: number
  },
  summary: {
    totalQuestions: number,
    answered: number,
    skipped: number,
    correct: number,
    incorrect: number,
    scorePercentage: number,
    totalMarks: number,
    earnedMarks: number
  }
}
```

**Business Logic:**

1. **Validate Session:**
   - Ensure session belongs to user
   - Check status is 'in_progress'

2. **Calculate Statistics:**

   ```sql
   SELECT
     COUNT(*) as total_questions,
     COUNT(student_answer) as answered,
     COUNT(*) FILTER (WHERE student_answer IS NULL) as skipped,
     COUNT(*) FILTER (WHERE is_correct = true) as correct,
     COUNT(*) FILTER (WHERE is_correct = false) as incorrect,
     SUM(marks) FILTER (WHERE is_correct = true) as earned_marks,
     SUM(marks) as total_marks
   FROM quickfire_questions
   WHERE session_id = :sessionId
   ```

3. **Update Session:**

   ```sql
   UPDATE quickfire_sessions SET
     status = 'completed',
     completed_at = NOW(),
     time_spent_seconds = :timeSpent,
     score_percentage = (earned_marks / total_marks) * 100,
     total_marks = :totalMarks,
     earned_marks = :earnedMarks,
     updated_at = NOW()
   WHERE id = :sessionId
   ```

4. **Return Summary**

**Performance:** Simple aggregation, <100ms

**Note:** Session auto-completes when:

- Timer expires (frontend calls this endpoint)
- Student answers all questions (frontend calls this endpoint)
- Student manually ends session (optional "End Session" button)

---

### 8. **Get Session Results**

**Endpoint:** `GET /api/quickfire/sessions/:sessionId/results`

**Purpose:** Fetch completed session results with all questions and evaluations for review mode.

**Response:** `200 OK`

```typescript
{
  session: {
    id: string,
    subject: string,
    grade: number,
    difficulty: string,
    status: 'completed',
    completedAt: string,
    timeSpentSeconds: number
  },
  summary: {
    totalQuestions: number,
    answered: number,
    skipped: number,
    correct: number,
    incorrect: number,
    scorePercentage: number,
    totalMarks: number,
    earnedMarks: number
  },
  questions: Array<{
    id: string,
    questionNumber: number,
    questionText: string,
    options: Array<{ id: string, text: string }>,
    correctAnswer: string,
    studentAnswer: string | null,
    isCorrect: boolean | null,
    aiExplanation: string | null,
    marks: number,
    isFlagged: boolean,
    answeredAt: string | null
  }>
}
```

**Business Logic:**

1. Validate session belongs to user
2. Fetch session record
3. Fetch all questions with evaluation results
4. Calculate summary stats (same as Complete endpoint)
5. Return complete results for review

**Use Case:**

- Results page after completion
- Review mode navigation
- Student returns to review past sessions

---

### Error Handling

All endpoints use standardized `AppError` responses:

```typescript
{
  error: {
    code: 'VALIDATION_ERROR' | 'SESSION_NOT_FOUND' | 'UNAUTHORIZED' | 'GENERATION_FAILED',
    message: string,
    details?: any
  }
}
```

**Status Codes:**

- `400` - Validation errors
- `401` - Unauthorized
- `404` - Session/question not found
- `409` - Session already completed
- `500` - Server/LLM errors

---

## Frontend Architecture

### Route Structure

```
/quickfire
  ├── /                    → QuickFire landing (handled by session configurator)
  ├── /:sessionId          → Active session page (answer questions)
  └── /:sessionId/results  → Results summary + review mode entry
```

### Page Modes

The QuickFire session page operates in two modes:

1. **Active Mode** (`status: 'in_progress'`)
   - Timer running
   - Answer submission enabled
   - Hints unlockable
   - Navigation enabled
   - Shows immediate feedback after each answer

2. **Review Mode** (`status: 'completed'`)
   - Timer hidden
   - Answer submission disabled
   - All questions viewable with correct answers
   - Student answers and AI explanations visible
   - Navigation enabled for studying

### Page Components

#### 1. **QuickFire Session Page** (Active Mode)

**File:** `/frontend/src/features/quickfire/index.tsx`

**Layout Structure (from Figma):**

```jsx
<QuickFirePage>
  {/* Header */}
  <Header>
    <Logo />
    <SessionInfo subject={subject} grade={grade} />
    <UserProfile />
  </Header>
  {/* Main Content */}
  <MainContainer>
    {/* Left Panel - 60% */}
    <QuestionPanel>
      <QuestionCard
        question={currentQuestion}
        selectedAnswer={answers[currentQuestion.id]}
        onSubmit={handleSubmitAnswer}
        showFeedback={feedback[currentQuestion.id]}
        isAnswered={!!answers[currentQuestion.id]}
      />
      <QuestionMapWidget
        questions={questions}
        currentIndex={currentIndex}
        results={questionResults} // correct/incorrect/skipped
        flags={flags}
        onNavigate={goToQuestion}
      />
    </QuestionPanel>

    {/* Right Panel - 40% */}
    <HintsPanel>
      <AITutorHints
        questionId={currentQuestion.id}
        onRequestHints={generateHints}
        onShowSolution={showSolutionModal}
        isAnswered={!!answers[currentQuestion.id]}
      />
    </HintsPanel>
  </MainContainer>
  {/* Footer */}
  <Footer>
    <ProgressIndicator
      total={questions.length}
      correct={correctCount}
      incorrect={incorrectCount}
      skipped={skippedCount}
    />
    <Timer
      startTime={session.startedAt}
      durationMinutes={session.timerMinutes}
      onExpire={handleTimerExpire}
    />
  </Footer>
  {/* Modals */}
  <SolutionModal />
  <FeedbackModal /> {/* Shows after each answer submission */}
</QuickFirePage>
```

#### 2. **Results Page**

**File:** `/frontend/src/features/quickfire/results.tsx`

**Layout:**

- **Score Summary Card:**
  - Large score display: "15/20 Correct" (75%)
  - Breakdown: ✓ 15 Correct | ✗ 3 Incorrect | ⊘ 2 Skipped
  - Time taken vs. time allowed
- **Action Buttons:**
  - **[Review Quiz]** → Navigate to `/quickfire/:sessionId` in review mode (shows Q1)
  - **[Try New Quiz]** → Return to session configurator to start fresh session with new random questions
  - **[Back to Dashboard]** → Navigate to main dashboard
- **Quick Stats:**
  - Subject and difficulty
  - Date completed
  - Performance trend (if multiple sessions exist)

### Component Breakdown

#### Core Components (`/frontend/src/features/quickfire/components/`)

```
components/
  ├── question-card.tsx          # Question display + MCQ options + submit button
  ├── feedback-card.tsx          # Shows correct/incorrect with AI explanation
  ├── question-map.tsx           # Grid showing correct/incorrect/skipped/flagged
  ├── ai-hints-panel.tsx         # Progressive time-based hints
  ├── solution-modal.tsx         # Full solution overlay
  ├── timer-display.tsx          # Countdown timer with warnings
  ├── progress-stats.tsx         # Correct/incorrect/skipped counts
  ├── results-summary.tsx        # Results page score card
  ├── review-question-card.tsx   # Read-only question view with answers
  └── navigation-buttons.tsx     # Previous/Next + Flag
```

---

### Component Specifications

#### **QuestionCard**

**Props:**

```typescript
interface QuestionCardProps {
  question: QuickFireQuestion;
  selectedAnswer: string | null;
  onSelectAnswer: (answer: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  feedback: {
    isCorrect: boolean;
    explanation: string;
    correctAnswer: string;
  } | null;
  showFeedback: boolean;
}
```

**Design (from Figma):**

- Glass card with border (`bg-slate-900/60`)
- Header: Question number badge + timer + marks badge
- Question text: Large (1.15rem), medium weight
- Options: 4 buttons (A/B/C/D) with hover states
  - Unselected: Gray glass (`bg-slate-800`)
  - Selected (before submit): Blue outline (`border-2 border-primary`)
  - Correct (after submit): Green gradient (`border-2 border-green-500 bg-green-500/10`)
  - Incorrect (after submit): Red gradient (`border-2 border-red-500 bg-red-500/10`)
- Submit button: Appears when answer selected, primary gradient
- Feedback card: Shows below options after submission
  - ✓ Correct (green) or ✗ Incorrect (red) badge
  - AI explanation in expandable panel
  - "Next Question" button

**Behavior:**

1. Student selects option → visual highlight
2. Submit button becomes active
3. Click submit → call API, show loading
4. API returns → show feedback card with animation
5. Options become disabled, correct answer highlighted
6. Student can see explanation and navigate to next

---

#### **QuestionMap**

**Props:**

```typescript
interface QuestionMapProps {
  questions: QuickFireQuestion[];
  currentIndex: number;
  results: Record<
    string,
    {
      isAnswered: boolean;
      isCorrect: boolean | null;
      isFlagged: boolean;
    }
  >;
  onNavigate: (index: number) => void;
}
```

**Design:**

- Grid layout (`grid grid-cols-10 gap-2.5`)
- Each cell: Square button with number
- States:
  - **Correct:** `bg-green-500` (green, white text)
  - **Incorrect:** `bg-red-500` (red, white text)
  - **Unanswered:** `bg-slate-800` (gray, muted text)
  - **Flagged:** `border-2 border-amber-500` (amber outline, added to any state)
  - **Current:** `ring-2 ring-primary ring-offset-2` (blue ring)
- Legend: 4 chips showing color meanings (Correct, Incorrect, Unanswered, Flagged)

**Behavior:**

- Click any question → navigate instantly
- Hover: Slight scale transform
- Current question has focus ring
- Updates in real-time as student answers questions

---

#### **AIHintsPanel**

**Props:**

```typescript
interface AIHintsPanelProps {
  questionId: string;
  onShowSolution: () => void;
}
```

**Design (from Figma):**

- Glass panel with purple glow accent
- Header: AI icon + "AI Tutor Hints" title
- Hint cards:
  - **Unlocked:** Blue/purple gradient, expandable, shows content
  - **Locked:** Gray, lock icon, disabled state
- Bottom: "Show Full Solution" button (locked icon)

**Behavior:**

1. **Initial Load:** Fetch hints from API (`/questions/:id/hints`)
2. **Progressive Unlock:**
   - Hint 1: Always unlocked
   - Hint 2: Unlocks after 30s OR if Hint 1 expanded
   - Hint 3: Unlocks after 60s OR if Hint 2 expanded
3. **Show Solution Button:**
   - Unlocks after all 3 hints viewed OR 90s elapsed
   - Click → open modal with full solution

**State Machine:**

```typescript
type HintState = 'locked' | 'unlocked' | 'expanded';
hints: Array<{ number: 1 | 2 | 3; state: HintState; text: string }>;
```

---

#### **SolutionModal**

**Props:**

```typescript
interface SolutionModalProps {
  questionId: string;
  isOpen: boolean;
  onClose: () => void;
}
```

**Design:**

- Full-screen overlay with blur backdrop
- Centered card (max-w-4xl)
- Content: Markdown with KaTeX math rendering
- Header: "Complete Solution" + close button
- Footer: "Close" button

**Behavior:**

- Fetch from `/questions/:id/solution` on open
- Render markdown with `MarkdownRenderer` component (supports KaTeX)
- Escape key to close

---

#### **TimerDisplay**

**Props:**

```typescript
interface TimerDisplayProps {
  startTime: string; // ISO timestamp
  durationMinutes: number;
  onExpire: () => void;
}
```

**Design (from Figma):**

- Glass pill badge with timer icon
- Countdown format: `42m remaining` or `03:45` (MM:SS)
- Color changes:
  - Normal: `text-primary` (blue)
  - <5 minutes: `text-amber-500` (amber)
  - <1 minute: `text-red-500` (red, pulsing animation)

**Behavior:**

- Client-side countdown using `useEffect` + `setInterval`
- Calculates remaining: `(startTime + duration) - now`
- Auto-submit when timer hits 0
- Shows warning modal at 5 minutes remaining

---

#### **ProgressStats**

**Props:**

```typescript
interface ProgressStatsProps {
  totalQuestions: number;
  correct: number;
  incorrect: number;
  skipped: number;
}
```

**Design:**

- Three stat chips in footer
- Format: "12/20" as main display, then breakdown below
- Correct: Green text/border
- Incorrect: Red text/border
- Skipped: Gray text/border

**Behavior:**

- Updates in real-time as student answers
- Shows current progress toward completion

---

### Responsive Design

**Breakpoints (from design system):**

- `sm`: 640px
- `md`: 768px
- `lg`: 1024px

**Mobile Adaptations (<768px):**

- Stack panels vertically (question on top, hints below)
- Question map: Switch to horizontal scroll with fewer columns
- Footer: Stack progress/timer/button vertically
- Reduce padding/margins

---

## State Management

### Zustand Store: `useQuickFireStore`

**File:** `/frontend/src/features/quickfire/store/quickfire-store.ts`

**State Schema:**

```typescript
interface QuickFireState {
  // Session Data
  session: QuickFireSession | null;
  questions: QuickFireQuestion[];
  currentIndex: number;

  // Answer & Feedback State
  selectedAnswers: Record<string, string | null>; // questionId → selected option (before submit)
  feedback: Record<
    string,
    {
      isCorrect: boolean;
      explanation: string;
      correctAnswer: string;
      answeredAt: string;
    } | null
  >; // questionId → evaluation feedback
  flags: Record<string, boolean>; // questionId → isFlagged

  // Hints Cache
  hintsCache: Record<string, AIHint[]>; // questionId → hints array
  solutionsCache: Record<string, Solution>; // questionId → solution

  // UI State
  isSubmittingAnswer: boolean;
  isSolutionModalOpen: boolean;
  currentSolutionQuestionId: string | null;

  // Timer State
  timeRemaining: number; // seconds
  isTimerExpired: boolean;

  // Actions
  initializeSession: (session: QuickFireSession, questions: QuickFireQuestion[]) => void;
  setCurrentIndex: (index: number) => void;
  selectAnswer: (questionId: string, answer: string) => void;
  submitAnswer: (questionId: string) => Promise<void>;
  toggleFlag: (questionId: string) => void;
  saveHints: (questionId: string, hints: AIHint[]) => void;
  saveSolution: (questionId: string, solution: Solution) => void;
  completeSession: () => Promise<void>;
  resetStore: () => void;
}
```

**Persistence:**

- Use Zustand's `persist` middleware
- Storage: `localStorage`
- Key: `graspd-quickfire-state`
- **Sync on load:** Merge localStorage with server state (server wins for conflicts)

**Key Behaviors:**

1. **Answer Selection (Local State Only):**

   ```typescript
   selectAnswer: (questionId, answer) => {
     set((state) => ({
       selectedAnswers: { ...state.selectedAnswers, [questionId]: answer },
     }));
     // No API call yet - just UI update
   };
   ```

2. **Answer Submission (API Call):**

   ```typescript
   submitAnswer: async (questionId) => {
     set({ isSubmittingAnswer: true });

     const answer = get().selectedAnswers[questionId];
     const timeSpent = calculateTimeSpent(questionId);

     try {
       const result = await quickfireApi.submitAnswer(questionId, {
         studentAnswer: answer,
         timeSpentSeconds: timeSpent,
       });

       // Store feedback
       set((state) => ({
         feedback: {
           ...state.feedback,
           [questionId]: {
             isCorrect: result.isCorrect,
             explanation: result.explanation,
             correctAnswer: result.correctAnswer,
             answeredAt: new Date().toISOString(),
           },
         },
         isSubmittingAnswer: false,
       }));

       // Show feedback animation
       showFeedbackCard();
     } catch (error) {
       toast.error('Failed to submit answer');
       set({ isSubmittingAnswer: false });
     }
   };
   ```

3. **Navigation:**

   ```typescript
   setCurrentIndex: (index) => {
     if (index >= 0 && index < questions.length) {
       set({ currentIndex: index });
       // Auto-scroll to top
       window.scrollTo({ top: 0, behavior: 'smooth' });
     }
   };
   ```

4. **Auto-Complete on All Answered:**

   ```typescript
   // In component
   useEffect(() => {
     const allAnswered = questions.every(
       (q) => feedback[q.id] !== null || selectedAnswers[q.id] !== null,
     );

     if (allAnswered && session.status === 'in_progress') {
       // Student answered everything
       completeSession();
     }
   }, [feedback, questions]);
   ```

5. **Timer Management:**

   ```typescript
   // In component using store
   useEffect(() => {
     const interval = setInterval(() => {
       const remaining = calculateRemaining(session.startedAt, session.timerMinutes);
       setTimeRemaining(remaining);

       if (remaining <= 0 && !isTimerExpired) {
         setIsTimerExpired(true);
         completeSession(); // Auto-complete on timer expiry
       }
     }, 1000);

     return () => clearInterval(interval);
   }, [session]);
   ```

---

### API Client: `quickfireApi`

**File:** `/frontend/src/features/quickfire/api/quickfire-client.ts`

**Functions:**

```typescript
export const quickfireApi = {
  // Session Management
  createSession: (config: SessionConfig) =>
    Promise<{ session: QuickFireSession, questions: QuickFireQuestion[] }>

  getSession: (sessionId: string) =>
    Promise<{
      session: QuickFireSession,
      questions: QuickFireQuestion[],
      feedback: Record<string, QuestionFeedback>
    }>

  // Answer Submission (immediate evaluation)
  submitAnswer: (questionId: string, data: {
    studentAnswer: string,
    timeSpentSeconds?: number
  }) =>
    Promise<{
      isCorrect: boolean,
      correctAnswer: string,
      explanation: string,
      marks: number,
      earnedMarks: number
    }>

  // Flag Management
  toggleFlag: (questionId: string, isFlagged: boolean) =>
    Promise<void>

  // Hints & Solutions
  getHints: (questionId: string) =>
    Promise<{ hints: AIHint[] }>

  getSolution: (questionId: string) =>
    Promise<{ solution: Solution }>

  // Session Completion
  completeSession: (sessionId: string, timeSpent: number) =>
    Promise<{ session: QuickFireSession, summary: SessionSummary }>

  getResults: (sessionId: string) =>
    Promise<{
      session: QuickFireSession,
      summary: SessionSummary,
      questions: QuestionWithFeedback[]
    }>
}
```

**Implementation Notes:**

- Use `fetch` with `AbortController` for cancellation
- Retry logic for transient failures (max 3 retries)
- Toast notifications for errors
- Loading states managed in store

---

## AI Integration

### Question Generation Strategy

**Primary Source: Synthetic QA Pairs**

```sql
-- Query existing questions
SELECT
  id,
  question_text,
  question_type,
  options,
  correct_answer,
  marks,
  bloom_level,
  sub_strand
FROM synthetic_qa_pairs
WHERE grade = :grade
  AND subject = :subject
  AND bloom_level BETWEEN :minBloom AND :maxBloom
ORDER BY RANDOM()
LIMIT :questionCount
```

**Difficulty Mapping:**

- Easy: Bloom levels 1-2 (Remember, Understand)
- Medium: Bloom levels 3-4 (Apply, Analyze)
- Hard: Bloom levels 5-6 (Evaluate, Create)

**Fallback: On-Demand Generation**

If synthetic pool is insufficient (<50 questions for grade+subject):

```typescript
// Retrieve diverse curriculum chunks
const chunks = await retriever.retrieve({
  grade,
  subject,
  query: `Generate diverse questions covering all sub-strands`,
  limit: 20,
  contentTypes: ['curriculum_design', 'notes', 'knec_exam'],
});

// Call LLM
const prompt = `
You are a CBC-aligned assessment creator for Grade ${grade} ${subject}.

Generate ${questionCount} multiple-choice questions with these requirements:
- Difficulty: ${difficulty} (Bloom levels ${bloomRange})
- Each question: 4 options (A/B/C/D), one correct
- Marks: 3-7 per question
- Cover diverse sub-strands from context
- Age-appropriate language for Grade ${grade}
- Kenyan context (use local examples, currencies, place names)

Context from curriculum:
${chunks.map((c) => c.content).join('\n\n')}

Return JSON array:
[
  {
    "questionText": "...",
    "options": [
      { "id": "A", ", ""text": "..." },
      { "id": "Btext": "..." },
      { "id": "C", "text": "..." },
      { "id": "D", "text": "..." }
    ],
    "correctAnswer": "A",
    "marks": 5,
    "bloomLevel": 3,
    "subStrand": "Algebra"
  },
  ...
]
`;

const result = await generateObject({
  model: openai('gpt-4o-mini'),
  schema: z.array(QuestionSchema),
  prompt,
});

return result.object;
```

---

### Hints Generation

**Prompt Template:**

```typescript
const generateHintsPrompt = (question: QuickFireQuestion, context: string) => `
You are a CBC Grade ${question.grade} ${question.subject} tutor using the Socratic method.

Generate 3 progressive hints for this question:

**Question:** ${question.questionText}

**Options:**
${question.options.map((o) => `${o.id}. ${o.text}`).join('\n')}

**Curriculum Context:**
${context}

**Requirements:**
- Hint 1: High-level concept reminder (e.g., "Think about the formula for combined rates")
- Hint 2: Point to specific rule/formula (e.g., "Pipe A's rate is 1/4 per hour")
- Hint 3: Strong nudge without revealing answer (e.g., "Calculate the net rate when both work together")
- Do NOT reveal the correct answer explicitly
- Use Grade ${question.grade} vocabulary
- Encourage reasoning, not memorization

Return JSON:
{
  "hint1": "...",
  "hint2": "...",
  "hint3": "..."
}
`;
```

---

### Solution Generation

**Prompt Template:**

```typescript
const generateSolutionPrompt = (question: QuickFireQuestion, context: string) => `
Provide a complete, step-by-step solution for this CBC Grade ${question.grade} ${question.subject} question.

**Question:** ${question.questionText}

**Correct Answer:** ${question.correctAnswer}

**Curriculum Context:**
${context}

**Format Requirements:**
1. **What's Being Asked:** Restate the problem clearly
2. **Key Concepts:** List formulas, rules, definitions needed
3. **Step-by-Step Solution:**
   - Show all calculations with units
   - Explain each step's reasoning
   - Use KaTeX for math notation (wrap in $...$)
4. **Final Answer:** State answer with units and brief justification

**Example KaTeX:**
- Inline: $\\frac{1}{4} + \\frac{1}{6}$
- Block: $$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

Use CBC terminology. Grade ${question.grade} language.

Return Markdown text.
`;
```

---

### Evaluation System

**Immediate Per-Answer Evaluation (MCQ Only):**

QuickFire uses immediate evaluation - when a student submits an answer, the system:

1. Determines correctness (deterministic comparison)
2. Generates AI explanation of the answer

```typescript
async function evaluateAnswer(
  question: QuickFireQuestion,
  studentAnswer: string,
  context: string,
): Promise<AnswerEvaluation> {
  // 1. Determine correctness
  const isCorrect = studentAnswer === question.correctAnswer;
  const earnedMarks = isCorrect ? question.marks : 0;

  // 2. Generate AI explanation
  const explanation = await generateExplanation({
    question: question.questionText,
    options: question.options,
    correctAnswer: question.correctAnswer,
    studentAnswer,
    isCorrect,
    grade: question.grade,
    subject: question.subject,
    context, // Curriculum chunk if available
  });

  return {
    isCorrect,
    correctAnswer: question.correctAnswer,
    explanation,
    marks: question.marks,
    earnedMarks,
  };
}
```

**Explanation Generation Prompt:**

```typescript
const generateExplanation = async (params) => `
You are a CBC Grade ${params.grade} ${params.subject} tutor.

Provide a clear, encouraging explanation for this MCQ answer.

**Question:** ${params.question}

**Options:**
${params.options.map((o) => `${o.id}. ${o.text}`).join('\n')}

**Correct Answer:** ${params.correctAnswer}
**Student's Answer:** ${params.studentAnswer}
**Result:** ${params.isCorrect ? 'CORRECT' : 'INCORRECT'}

${params.context ? `**Curriculum Context:**\n${params.context}` : ''}

**Instructions:**
${
  params.isCorrect
    ? `
- Explain WHY this answer is correct (2-3 sentences)
- Reference the key concept or reasoning
- Reinforce understanding with a brief example
- Be encouraging and affirming
`
    : `
- Explain WHY the correct answer (${params.correctAnswer}) is right
- Explain WHY the student's answer (${params.studentAnswer}) is incorrect
- Point to the key concept they should review
- Be supportive and encouraging, not discouraging
`
}

**Tone:** Warm, educational, age-appropriate for Grade ${params.grade}
**Length:** 2-4 sentences maximum
**Language:** Use CBC terminology, Kenyan context where relevant

Return plain text explanation only (no JSON, no formatting).
`;
```

**Example Explanations:**

**Correct Answer:**

> "Excellent! You correctly identified that the combined rate is 1/4 - 1/6 = 1/12 of the tank per hour. Since we need to fill 75% (or 3/4) of the tank, dividing 3/4 by 1/12 gives us 9 hours. This demonstrates strong understanding of combined rates in work problems."

**Incorrect Answer:**

> "Not quite. The correct answer is C (12 hours). Remember that Pipe B is emptying the tank, so we subtract its rate: 1/4 - 1/6 = 1/12 per hour. To fill 75% of the tank takes (3/4) ÷ (1/12) = 9 hours, but the question asks for full capacity time. Review the concept of combined work rates."

**Performance Considerations:**

- Explanation generation: <2s per question (streaming LLM response)
- No batch processing needed (single question at a time)
- Cache explanations in DB for future sessions with same question

---

## File Structure

```
graspd/
├── backend/
│   └── src/
│       ├── db/
│       │   └── quickfire.schema.ts            # New schema (3 tables)
│       └── features/
│           └── quickfire/
│               ├── quickfire.routes.ts        # Express router
│               ├── quickfire.controller.ts    # Request handlers
│               ├── quickfire.service.ts       # Business logic
│               ├── quickfire.schema.ts        # Zod validation schemas
│               ├── question-generator.ts      # Question generation logic
│               ├── hints-generator.ts         # AI hints service
│               ├── explanation-generator.ts   # Answer explanation AI
│               └── types.ts                   # TypeScript interfaces
│
└── frontend/
    └── src/
        ├── routes/
        │   └── quickfire/
        │       ├── $sessionId/
        │       │   ├── index.tsx              # Active session / Review mode
        │       │   └── results.tsx            # Results summary page
        │       └── index.tsx                  # Landing (optional)
        │
        └── features/
            └── quickfire/
                ├── index.tsx                   # Main export
                ├── components/
                │   ├── question-card.tsx       # Question + options + submit
                │   ├── feedback-card.tsx       # Answer feedback display
                │   ├── question-map.tsx        # Status grid
                │   ├── ai-hints-panel.tsx      # Progressive hints
                │   ├── hint-card.tsx           # Individual hint
                │   ├── solution-modal.tsx      # Full solution
                │   ├── timer-display.tsx       # Countdown timer
                │   ├── progress-stats.tsx      # Correct/incorrect/skipped
                │   ├── results-summary.tsx     # Results page card
                │   ├── review-question-card.tsx # Read-only review
                │   └── navigation-buttons.tsx  # Prev/Next + Flag
                ├── store/
                │   └── quickfire-store.ts      # Zustand state
                ├── api/
                │   └── quickfire-client.ts     # API wrapper
                ├── hooks/
                │   ├── use-quickfire-session.ts
                │   ├── use-timer.ts
                │   └── use-keyboard-nav.ts
                ├── utils/
                │   ├── stats-calculator.ts     # Calculate session stats
                │   └── timer-helpers.ts
                └── types.ts                    # TypeScript interfaces
```

---

## Implementation Phases

### Phase 1: Foundation (Days 1-2)

**Goal:** Database + Basic API

- [ ] Create database migration for 4 new tables
- [ ] Implement Drizzle schema definitions
- [ ] Set up API routes structure (`/api/quickfire`)
- [ ] Implement session creation endpoint (without AI, use mock questions)
- [ ] Implement answer save endpoint
- [ ] Write API integration tests

**Deliverable:** Backend can create sessions and save answers

---

### Phase 2: Question Generation (Days 3-4)

**Goal:** Integrate RAG for question generation

- [ ] Build question generator service
  - [ ] Synthetic QA query logic
  - [ ] Fallback AI generation with structured output
- [ ] Implement bloom level filtering
- [ ] Add difficulty mapping
- [ ] Test with real curriculum data
- [ ] Add caching layer for generated questions

**Deliverable:** API returns real questions from curriculum

---

### Phase 3: Frontend Shell (Days 5-6)

**Goal:** Basic UI with navigation and answer selection

- [ ] Create Zustand store
- [ ] Build main QuickFire page layout
- [ ] Implement QuestionCard component (selection only, no submit yet)
- [ ] Implement QuestionMap component
- [ ] Add navigation (Next/Previous buttons)
- [ ] Integrate with session creation API
- [ ] Add answer selection UI

**Deliverable:** Students can navigate and select answers

---

### Phase 4: Immediate Evaluation (Day 7)

**Goal:** Per-question submission and AI feedback

- [ ] Implement answer submission API endpoint
- [ ] Build explanation generator service (LLM integration)
- [ ] Add submit button to QuestionCard
- [ ] Create FeedbackCard component (correct/incorrect + explanation)
- [ ] Add loading states during evaluation
- [ ] Update QuestionMap to show correct/incorrect colors
- [ ] Implement TimerDisplay component
- [ ] Add auto-complete logic when timer expires

**Deliverable:** Students can submit answers and see immediate feedback

---

### Phase 5: AI Hints System (Days 8-9)

**Goal:** Progressive hints feature

- [ ] Build hints generator service
- [ ] Implement hints API endpoint
- [ ] Create AIHintsPanel component
- [ ] Add HintCard with lock/unlock states
- [ ] Implement progressive unlock logic (time-based)
- [ ] Add solution modal
- [ ] Test hint quality with real questions

**Deliverable:** Students can request hints

---

### Phase 6: Results & Review Mode (Days 10-11)

**Goal:** Results summary and review functionality

- [ ] Implement session completion endpoint
- [ ] Create results page with score summary
- [ ] Add detailed stats (correct/incorrect/skipped breakdown)
- [ ] Build review mode (read-only question viewing)
- [ ] Add "Review Quiz" button that navigates back to Q1
- [ ] Implement ReviewQuestionCard component
- [ ] Add "Try New Quiz" flow (return to configurator, generates fresh random questions)
- [ ] Test session state transitions

**Deliverable:** Complete post-session experience

---

### Phase 7: Polish & UX (Days 12-13)

**Goal:** Production-ready experience

- [ ] Add loading skeletons
- [ ] Implement error boundaries
- [ ] Add toast notifications
- [ ] Mobile responsive design
- [ ] Keyboard shortcuts (arrow keys for navigation)
- [ ] Flag question feature
- [ ] Add accessibility (ARIA labels, focus management)
- [ ] Performance optimization (lazy load hints)

**Deliverable:** Polished, professional UI

---

### Phase 8: Testing & Deployment (Day 14)

**Goal:** Launch-ready

- [ ] E2E tests (Playwright)
- [ ] Load testing (simulate 100 concurrent sessions)
- [ ] Security audit (RLS policies, auth checks)
- [ ] Monitoring setup (Sentry, analytics)
- [ ] Documentation (API docs, user guide)
- [ ] Staging deployment
- [ ] Production release

**Deliverable:** QuickFire live in production

---

## Testing Strategy

### Backend Tests

#### Unit Tests (`vitest`)

```typescript
// quickfire.service.test.ts
describe('QuickFireService', () => {
  describe('createSession', () => {
    it('should create session with synthetic questions', async () => {
      const session = await service.createSession(userId, config);
      expect(session.questions).toHaveLength(15);
      expect(session.questions[0]).toHaveProperty('questionText');
    });

    it('should fallback to AI generation when synthetic pool empty', async () => {
      // Mock empty synthetic_qa_pairs
      // Verify AI generation called
    });
  });

  describe('evaluateSession', () => {
    it('should score all MCQs correctly', async () => {
      const results = await service.evaluateSession(sessionId);
      expect(results.scorePercentage).toBe(80);
    });

    it('should use LLM for open-ended questions', async () => {
      // Mock LLM response
      // Verify feedback generated
    });
  });
});
```

#### Integration Tests

```typescript
// quickfire.routes.test.ts
describe('POST /api/quickfire/sessions', () => {
  it('should return 401 without auth', async () => {
    const res = await request(app).post('/api/quickfire/sessions');
    expect(res.status).toBe(401);
  });

  it('should create session for authenticated user', async () => {
    const res = await request(app)
      .post('/api/quickfire/sessions')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ difficulty: 'medium', timerMinutes: 30, questionCount: 10 });

    expect(res.status).toBe(201);
    expect(res.body.session).toHaveProperty('id');
    expect(res.body.questions).toHaveLength(10);
  });
});
```

---

### Frontend Tests

#### Component Tests (`vitest` + `@testing-library/react`)

```typescript
// question-card.test.tsx
describe('QuestionCard', () => {
  it('should render question and options', () => {
    render(<QuestionCard question={mockQuestion} onAnswer={jest.fn()} />)
    expect(screen.getByText(mockQuestion.questionText)).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(4)
  })

  it('should highlight selected answer', () => {
    render(<QuestionCard question={mockQuestion} selectedAnswer="C" />)
    const optionC = screen.getByText('C')
    expect(optionC.closest('button')).toHaveClass('border-primary')
  })

  it('should call onAnswer when option clicked', async () => {
    const onAnswer = jest.fn()
    render(<QuestionCard question={mockQuestion} onAnswer={onAnswer} />)
    await userEvent.click(screen.getByText('A'))
    expect(onAnswer).toHaveBeenCalledWith('A')
  })
})
```

#### Store Tests

```typescript
// quickfire-store.test.ts
describe('useQuickFireStore', () => {
  it('should initialize with null session', () => {
    const { session } = useQuickFireStore.getState();
    expect(session).toBeNull();
  });

  it('should cache answers locally', () => {
    const { answerQuestion, answers } = useQuickFireStore.getState();
    answerQuestion('q1', 'A');
    expect(answers['q1']).toBe('A');
  });
});
```

---

### E2E Tests (`Playwright`)

```typescript
// quickfire.spec.ts
test('complete quickfire session flow', async ({ page }) => {
  // Login
  await page.goto('/login');
  await login(page, testUser);

  // Start session
  await page.goto('/quickfire');
  await page.click('button:has-text("Start QuickFire")');

  // Answer questions
  await page.click('button:has-text("A")'); // Answer Q1
  await page.click('button:has-text("Next")');
  await page.click('button:has-text("B")'); // Answer Q2

  // Navigate back
  await page.click('button:has-text("Previous")');
  expect(await page.locator('button:has-text("A")').getAttribute('class')).toContain(
    'border-primary',
  );

  // Use hints
  await page.click('text=Hint 1');
  expect(await page.locator('.hint-content').isVisible()).toBe(true);

  // Submit
  await page.click('text=Finish & Submit');
  await page.click('button:has-text("Yes, Submit")');

  // Verify results
  await page.waitForURL(/\/quickfire\/.*\/results/);
  expect(await page.locator('text=Score').isVisible()).toBe(true);
});
```

---

## Security & Performance

### Security Considerations

1. **Row Level Security (RLS):**
   - All QuickFire tables enforce user isolation
   - Server validates `userId` from JWT, never trusts client

2. **Grade Enforcement:**
   - Grade fetched from `student_profiles` server-side
   - Client cannot spoof grade to access different questions

3. **Answer Integrity:**
   - `correctAnswer` never sent to client during session
   - Revealed only in results after submission

4. **Rate Limiting:**
   - Hint generation: Max 5 requests/minute per user
   - Session creation: Max 3 sessions/hour per user

5. **Input Validation:**
   - Zod schemas on all API inputs
   - Sanitize student answers before LLM eval (prevent prompt injection)

6. **Content Security:**
   - No PII sent to LLM (per KDPA compliance)
   - Curriculum content stays within system boundaries

---

### Performance Optimization

1. **Question Pre-generation:**
   - All questions generated on session start (no mid-session latency)
   - Target: <3s for 20 questions (using synthetic_qa_pairs)
   - Fallback: <10s if AI generation needed

2. **Immediate Evaluation:**
   - Per-question evaluation on submit
   - Target: <2s per answer (includes explanation generation)
   - Streaming LLM response for perceived speed
   - Show loading spinner with encouraging messages

3. **Explanation Caching:**
   - Store explanations with question in DB
   - Reuse explanations for same question across sessions
   - Cache hit rate improves over time
   - Reduces LLM API costs significantly

4. **Hints Caching:**
   - Store hints in DB after first generation
   - Reuse for same question in future sessions
   - 3 hints + 1 solution per question (4 DB records)

5. **Frontend Optimization:**
   - Lazy load solution modal content
   - Prefetch next question while current loads
   - Virtualize question map if >50 questions
   - Memoize QuestionCard components
   - Use React Suspense for async hint loading

6. **Database Indexes:**

   ```sql
   CREATE INDEX idx_quickfire_sessions_user_status
     ON quickfire_sessions(user_id, status);

   CREATE INDEX idx_quickfire_questions_session_number
     ON quickfire_questions(session_id, question_number);

   CREATE INDEX idx_quickfire_questions_evaluation
     ON quickfire_questions(session_id, is_correct)
     WHERE is_correct IS NOT NULL;
   ```

7. **Monitoring Targets:**
   - P50 evaluation latency: <1.5s
   - P95 evaluation latency: <3s
   - Alert on evaluation failure rate >5%
   - Track explanation cache hit rate (target >60%)

---

## Confirmed Design Decisions

### Key Features (Approved):

1. **Question Count:**
   - ✅ Configurable via sessionConfig slider
   - Common options: 10, 15, 20, 25 questions
   - No hard limit, but recommended max 30 for single session

2. **Question Types:**
   - ✅ **MCQ only** for v1 (Multiple Choice Questions)
   - 4 options per question (A/B/C/D)
   - Future: May add True/False as separate type

3. **Evaluation Flow:**
   - ✅ **Immediate per-question evaluation**
   - Student submits → AI evaluates → shows feedback immediately
   - NO batch submission at end
   - Explanation generated for every answer (correct or incorrect)

4. **Hint Unlock:**
   - ✅ **Time-based unlocking**
   - Hint 1: Available immediately
   - Hint 2: Unlocks after 30s
   - Hint 3: Unlocks after 60s
   - Full solution: Unlocks after 90s or all hints viewed

5. **Results Display:**
   - ✅ **Detailed breakdown** on results page:
     - X correct / Y total (percentage)
     - Number correct (green)
     - Number incorrect (red)
     - Number skipped (gray)
     - Time taken vs time allowed
   - ✅ **Show all answers** in review mode
   - ✅ **Review Quiz button** returns to Q1 with answers visible

6. **Session Completion:**
   - ✅ Auto-complete when timer expires
   - ✅ Auto-complete when all questions answered
   - No manual "Finish" button needed

7. **New Questions:**
   - ✅ **Students can get new questions anytime**
   - Each session generates fresh random questions (even for same subject)
   - "Try New Quiz" button in results → returns to configurator for new session
   - Same completed session can be reviewed multiple times (read-only)

8. **Session Persistence:**
   - Completed sessions remain in database for review
   - Students can access past sessions from dashboard
   - No auto-expiry (stored indefinitely)

---

## Design System Alignment

### Color Palette (from Figma)

```css
/* Primary Brand */
--color-primary: #38bdf8 /* Sky blue - primary actions */ --color-secondary: #6467f2
  /* Indigo - accents */ /* Backgrounds */ --g-bg-dark: #0b0f19 /* Page background */
  --surface-dark: rgba(30, 41, 59, 0.4) /* Glass panels */ /* States */ --color-accent-blue: #38bdf8
  /* Attempted questions */ --color-accent-amber: #f59e0b /* Flagged questions */
  --slate-700: #334155 /* Unattempted */ /* Text */ --slate-200: #e2e8f0 /* Primary text */
  --slate-400: #94a3b8 /* Muted text */;
```

### Typography

- **Font Family:** Plus Jakarta Sans (primary), Bricolage Grotesque (display)
- **Question Text:** 1.15rem, medium weight (font-medium)
- **Options:** 1rem (text-lg), medium weight
- **Labels:** 0.75rem (text-xs), uppercase, wide tracking

### Glassmorphism Recipe

```css
.glass {
  background: rgba(30, 41, 59, 0.4);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.glass-card {
  background: linear-gradient(135deg, rgba(100, 103, 242, 0.1), rgba(56, 189, 248, 0.05));
  backdrop-filter: blur(16px);
  border: 1px solid rgba(100, 103, 242, 0.2);
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3);
}
```

### Component Class Patterns

```typescript
// Question option (unselected)
'glass rounded-xl p-4 border border-surface-border hover:border-slate-500';

// Question option (selected)
'glass-card rounded-xl p-4 border-2 border-primary bg-primary/10';

// Question map button (attempted)
'bg-primary text-background-dark rounded-md font-bold shadow-sm';

// Question map button (flagged)
'border-2 border-amber-500 bg-amber-500/20 text-amber-500 rounded-md';

// Timer (normal)
'glass px-5 py-2.5 rounded-full border-primary/20 bg-primary/5';

// Timer (warning)
'glass px-5 py-2.5 rounded-full border-red-500/20 bg-red-500/5 animate-pulse';
```

---

## Next Steps

### ✅ Design Decisions Confirmed

All architectural decisions have been finalized:

- MCQ-only questions with immediate per-question evaluation
- Configurable question count from sessionConfig
- Time-based hint unlocking
- Detailed results with review mode
- Fresh random questions for each new session (even same subject)

### Ready to Implement

**Phase 1** - Database & Backend Foundation (Start Immediately):

1. Create database migration for 3 new tables
2. Implement Drizzle schema definitions
3. Set up API routes structure (`/api/quickfire`)
4. Build session creation endpoint with question generation

**Phase 2** - Question Generation:

1. Integrate synthetic_qa_pairs queries
2. Add fallback AI generation
3. Test with real curriculum data

**Phase 3** - Frontend Shell:

1. Create Zustand store
2. Build session page layout
3. Implement QuestionCard and QuestionMap

**Phase 4** - Immediate Evaluation:

1. Build answer submission API
2. Implement explanation generator
3. Add feedback UI
4. Integrate timer

**Phase 5-8** - Hints, Results, Polish, Launch

### Timeline Estimate

- **14 days** for full implementation
- **18 days** with testing and polish
- **21 days** with comprehensive QA

### Ready to Start?

All requirements are documented. No blocking questions remain.

**Say the word and we'll begin with Phase 1!** 🚀

---

## Appendix

### API Endpoint Summary

| Method | Endpoint                                | Purpose                                  |
| ------ | --------------------------------------- | ---------------------------------------- |
| POST   | `/api/quickfire/sessions`               | Create session + generate questions      |
| GET    | `/api/quickfire/sessions/:id`           | Get session details                      |
| POST   | `/api/quickfire/questions/:id/submit`   | Submit answer + get immediate evaluation |
| PATCH  | `/api/quickfire/questions/:id/flag`     | Toggle flag                              |
| POST   | `/api/quickfire/questions/:id/hints`    | Generate progressive hints               |
| GET    | `/api/quickfire/questions/:id/solution` | Get full solution                        |
| POST   | `/api/quickfire/sessions/:id/complete`  | Mark session complete                    |
| GET    | `/api/quickfire/sessions/:id/results`   | Get results for review                   |

### Database Tables Summary

| Table                 | Purpose                          | Key Fields                                                |
| --------------------- | -------------------------------- | --------------------------------------------------------- |
| `quickfire_sessions`  | Session lifecycle                | status, score_percentage, timer_minutes, question_count   |
| `quickfire_questions` | Questions + answers + evaluation | question_text, student_answer, is_correct, ai_explanation |
| `quickfire_hints`     | AI-generated hints               | hint_number, hint_text, is_solution                       |

### Key Dependencies

**Backend:**

- Drizzle ORM (v0.36+)
- Vercel AI SDK (v4+)
- Zod (v3+)

**Frontend:**

- Zustand (v5+)
- TanStack Router (v1+)
- TanStack Query (v5+)

---

**End of Document**

This architecture is ready for implementation. Please review and provide feedback on any sections that need adjustment before we begin coding.
