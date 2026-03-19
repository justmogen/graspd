CREATE TYPE "public"."quickfire_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "public"."quickfire_question_type" AS ENUM('multiple_choice');--> statement-breakpoint
CREATE TYPE "public"."quickfire_session_status" AS ENUM('in_progress', 'completed', 'abandoned', 'timed_out');--> statement-breakpoint
--> statement-breakpoint
ALTER TABLE "student_workspaces" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

--> statement-breakpoint
ALTER TABLE "workspace_chat_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

--> statement-breakpoint
ALTER TABLE "workspace_sources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "quickfire_hints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"hint_number" integer NOT NULL,
	"hint_text" text NOT NULL,
	"is_solution" boolean DEFAULT false NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "unique_question_hint_number" UNIQUE("question_id","hint_number")
);
--> statement-breakpoint
ALTER TABLE "quickfire_hints" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "quickfire_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"question_number" integer NOT NULL,
	"question_text" text NOT NULL,
	"question_type" "quickfire_question_type" DEFAULT 'multiple_choice' NOT NULL,
	"options" jsonb NOT NULL,
	"correct_answer" text NOT NULL,
	"marks" integer DEFAULT 5 NOT NULL,
	"bloom_level" integer,
	"sub_strand" text,
	"source_chunk_id" uuid,
	"student_answer" text,
	"is_flagged" boolean DEFAULT false NOT NULL,
	"time_spent_seconds" integer,
	"is_correct" boolean,
	"ai_explanation" text,
	"evaluated_at" timestamp with time zone,
	"answered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quickfire_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "quickfire_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"subject" "subject" NOT NULL,
	"grade" integer NOT NULL,
	"difficulty" "quickfire_difficulty" NOT NULL,
	"timer_minutes" integer NOT NULL,
	"question_count" integer DEFAULT 15 NOT NULL,
	"status" "quickfire_session_status" DEFAULT 'in_progress' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"time_spent_seconds" integer,
	"score_percentage" numeric(5, 2),
	"total_marks" integer,
	"earned_marks" numeric(6, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quickfire_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "quickfire_hints" ADD CONSTRAINT "quickfire_hints_question_id_quickfire_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."quickfire_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quickfire_questions" ADD CONSTRAINT "quickfire_questions_session_id_quickfire_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quickfire_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- CREATE INDEX "idx_workspaces_student_id" ON "student_workspaces" USING btree ("student_id");--> statement-breakpoint
-- CREATE INDEX "idx_workspaces_created_at" ON "student_workspaces" USING btree ("created_at");--> statement-breakpoint
-- CREATE INDEX "idx_workspace_messages_workspace_id" ON "workspace_chat_messages" USING btree ("workspace_id");--> statement-breakpoint
-- CREATE INDEX "idx_workspace_messages_created_at" ON "workspace_chat_messages" USING btree ("workspace_id","created_at");--> statement-breakpoint
-- CREATE INDEX "idx_workspace_sources_workspace_id" ON "workspace_sources" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_hints_question" ON "quickfire_hints" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_questions_session" ON "quickfire_questions" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_questions_number" ON "quickfire_questions" USING btree ("session_id","question_number");--> statement-breakpoint
CREATE INDEX "idx_quickfire_sessions_user_id" ON "quickfire_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_sessions_status" ON "quickfire_sessions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_quickfire_sessions_subject_grade" ON "quickfire_sessions" USING btree ("grade","subject");--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "week";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "lesson_number";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "strand";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "sub_strand";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "specific_learning_outcomes";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "key_competencies";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "values";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "pcis";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "learning_experiences";--> statement-breakpoint
-- ALTER TABLE "lesson_plans" DROP COLUMN "assessment_rubric";