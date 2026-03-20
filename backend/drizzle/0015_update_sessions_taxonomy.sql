-- Update student_sessions table to use UUID-based taxonomy
-- Replaces old subject enum with subjectId UUID + topicId UUID + subtopicId UUID

-- Step 1: Add new UUID columns (nullable first)
ALTER TABLE "student_sessions"
ADD COLUMN "subject_id" uuid,
ADD COLUMN "topic_id" uuid,
ADD COLUMN "subtopic_id" uuid;

-- Step 2: Add foreign key constraints
ALTER TABLE "student_sessions"
ADD CONSTRAINT "student_sessions_subject_id_fk"
  FOREIGN KEY ("subject_id")
  REFERENCES "curriculum_subjects"("id")
  ON DELETE RESTRICT,
ADD CONSTRAINT "student_sessions_topic_id_fk"
  FOREIGN KEY ("topic_id")
  REFERENCES "curriculum_topics"("id")
  ON DELETE RESTRICT,
ADD CONSTRAINT "student_sessions_subtopic_id_fk"
  FOREIGN KEY ("subtopic_id")
  REFERENCES "curriculum_topic_subtopics"("id")
  ON DELETE SET NULL;

-- Step 3: Drop old columns (cannot be migrated automatically since there's no mapping)
-- These columns will need to be populated manually by migration script or dropped
ALTER TABLE "student_sessions"
DROP COLUMN IF EXISTS "subject",
DROP COLUMN IF EXISTS "active_sub_strand_id",
DROP COLUMN IF EXISTS "active_sub_strand_label";

-- Step 4: Make new UUID columns NOT NULL
ALTER TABLE "student_sessions"
ALTER COLUMN "subject_id" SET NOT NULL,
ALTER COLUMN "topic_id" SET NOT NULL;

-- Step 5: Add index for taxonomy lookups
CREATE INDEX "idx_sessions_taxonomy"
ON "student_sessions" ("subject_id", "topic_id");
