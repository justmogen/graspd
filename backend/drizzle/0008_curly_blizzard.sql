CREATE TABLE "lesson_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"subject" "subject" NOT NULL,
	"grade" integer NOT NULL,
	"term" integer,
	"week" integer,
	"lesson_number" integer,
	"strand" text,
	"sub_strand" text,
	"specific_learning_outcomes" jsonb,
	"key_competencies" jsonb,
	"values" jsonb,
	"pcis" jsonb,
	"learning_experiences" jsonb,
	"assessment_rubric" jsonb,
	"duration_minutes" integer DEFAULT 40,
	"resources_needed" jsonb,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lesson_plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "idx_lesson_plans_user_id" ON "lesson_plans" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_lesson_plans_user_subject" ON "lesson_plans" USING btree ("user_id","subject");