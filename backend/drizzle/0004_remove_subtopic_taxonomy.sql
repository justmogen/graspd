ALTER TABLE "student_sessions"
DROP COLUMN IF EXISTS "subtopic_id";
--> statement-breakpoint
DROP TABLE IF EXISTS "curriculum_topic_subtopics";
