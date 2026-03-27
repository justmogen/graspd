DROP TABLE "curriculum_topic_subtopics" CASCADE;--> statement-breakpoint
DROP TABLE "lesson_plans" CASCADE;--> statement-breakpoint
DROP TABLE "student_workspaces" CASCADE;--> statement-breakpoint
DROP TABLE "workspace_chat_messages" CASCADE;--> statement-breakpoint
DROP TABLE "workspace_sources" CASCADE;--> statement-breakpoint
DROP TABLE "quickfire_hints" CASCADE;--> statement-breakpoint
DROP TABLE "quickfire_questions" CASCADE;--> statement-breakpoint
DROP TABLE "quickfire_sessions" CASCADE;--> statement-breakpoint
ALTER TABLE "student_sessions" DROP CONSTRAINT "student_sessions_subtopic_id_curriculum_topic_subtopics_id_fk";
--> statement-breakpoint
ALTER TABLE "conversation_messages" ADD COLUMN "parsed_content" text;--> statement-breakpoint
ALTER TABLE "student_sessions" DROP COLUMN "subtopic_id";--> statement-breakpoint
DROP TYPE "public"."quickfire_difficulty";--> statement-breakpoint
DROP TYPE "public"."quickfire_question_type";--> statement-breakpoint
DROP TYPE "public"."quickfire_session_status";