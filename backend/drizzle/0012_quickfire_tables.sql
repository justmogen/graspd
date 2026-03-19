-- QuickFire Mode Tables Migration
-- Creates tables for QuickFire sessions, questions, and hints

-- =====================================================
-- 1. QuickFire Sessions Table
-- =====================================================
CREATE TABLE IF NOT EXISTS "quickfire_sessions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" TEXT NOT NULL,

  -- Session Config
  "subject" TEXT NOT NULL,
  "grade" INTEGER NOT NULL,
  "difficulty" TEXT NOT NULL CHECK ("difficulty" IN ('easy', 'medium', 'hard')),
  "timer_minutes" INTEGER NOT NULL CHECK ("timer_minutes" > 0),
  "question_count" INTEGER NOT NULL DEFAULT 15,

  -- Session Lifecycle
  "status" TEXT NOT NULL DEFAULT 'in_progress'
    CHECK ("status" IN ('in_progress', 'completed', 'abandoned', 'timed_out')),
  "started_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "completed_at" TIMESTAMPTZ,
  "time_spent_seconds" INTEGER,

  -- Scoring Results
  "score_percentage" NUMERIC(5,2),
  "total_marks" INTEGER,
  "earned_marks" NUMERIC(6,2),

  -- Metadata
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for quickfire_sessions
CREATE INDEX IF NOT EXISTS "idx_quickfire_sessions_user_id" ON "quickfire_sessions"("user_id");
CREATE INDEX IF NOT EXISTS "idx_quickfire_sessions_status" ON "quickfire_sessions"("status");
CREATE INDEX IF NOT EXISTS "idx_quickfire_sessions_subject_grade" ON "quickfire_sessions"("grade", "subject");

-- =====================================================
-- 2. QuickFire Questions Table
-- =====================================================
CREATE TABLE IF NOT EXISTS "quickfire_questions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "session_id" UUID NOT NULL REFERENCES "quickfire_sessions"("id") ON DELETE CASCADE,

  -- Question Content
  "question_number" INTEGER NOT NULL,
  "question_text" TEXT NOT NULL,
  "question_type" TEXT NOT NULL DEFAULT 'multiple_choice'
    CHECK ("question_type" IN ('multiple_choice')),

  -- Multiple Choice Options
  "options" JSONB NOT NULL,
  "correct_answer" TEXT NOT NULL,

  -- Question Metadata
  "marks" INTEGER NOT NULL DEFAULT 5,
  "bloom_level" INTEGER CHECK ("bloom_level" BETWEEN 1 AND 6),
  "sub_strand" TEXT,
  "source_chunk_id" UUID,

  -- Student Response
  "student_answer" TEXT,
  "is_flagged" BOOLEAN NOT NULL DEFAULT FALSE,
  "time_spent_seconds" INTEGER,

  -- Immediate Evaluation
  "is_correct" BOOLEAN,
  "ai_explanation" TEXT,
  "evaluated_at" TIMESTAMPTZ,

  -- Timestamps
  "answered_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for quickfire_questions
CREATE INDEX IF NOT EXISTS "idx_quickfire_questions_session" ON "quickfire_questions"("session_id");
CREATE INDEX IF NOT EXISTS "idx_quickfire_questions_number" ON "quickfire_questions"("session_id", "question_number");

-- =====================================================
-- 3. QuickFire Hints Table
-- =====================================================
CREATE TABLE IF NOT EXISTS "quickfire_hints" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "question_id" UUID NOT NULL REFERENCES "quickfire_questions"("id") ON DELETE CASCADE,

  -- Hint Content
  "hint_number" INTEGER NOT NULL,
  "hint_text" TEXT NOT NULL,

  -- Full Solution
  "is_solution" BOOLEAN NOT NULL DEFAULT FALSE,

  -- Metadata
  "generated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE("question_id", "hint_number")
);

-- Indexes for quickfire_hints
CREATE INDEX IF NOT EXISTS "idx_quickfire_hints_question" ON "quickfire_hints"("question_id");

-- =====================================================
-- 4. Row Level Security (RLS)
-- =====================================================

-- Enable RLS on all QuickFire tables
ALTER TABLE "quickfire_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quickfire_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quickfire_hints" ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own sessions
CREATE POLICY "quickfire_sessions_user_policy" ON "quickfire_sessions"
  FOR ALL
  USING (auth.uid()::text = user_id);

-- RLS Policy: Users can only access questions from their own sessions
CREATE POLICY "quickfire_questions_user_policy" ON "quickfire_questions"
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM "quickfire_sessions"
      WHERE "quickfire_sessions"."id" = "quickfire_questions"."session_id"
        AND "quickfire_sessions"."user_id" = auth.uid()::text
    )
  );

-- RLS Policy: Users can only access hints for questions in their own sessions
CREATE POLICY "quickfire_hints_user_policy" ON "quickfire_hints"
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM "quickfire_questions" q
      JOIN "quickfire_sessions" s ON s."id" = q."session_id"
      WHERE q."id" = "quickfire_hints"."question_id"
        AND s."user_id" = auth.uid()::text
    )
  );
