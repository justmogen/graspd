CREATE EXTENSION IF NOT EXISTS pgcrypto;--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint

CREATE TYPE "public"."chunk_type" AS ENUM('text', 'table');--> statement-breakpoint
CREATE TYPE "public"."content_type" AS ENUM('curriculum_design', 'notes', 'scheme_of_work', 'lesson_plan', 'knec_exam', 'knec_scoring_guide');--> statement-breakpoint
CREATE TYPE "public"."pipeline_step" AS ENUM('uploading', 'queued', 'parsing', 'chunked', 'embedding', 'qa_generating', 'done', 'failed');--> statement-breakpoint
CREATE TYPE "public"."curriculum_type" AS ENUM('cbc_primary', 'cbc_junior_secondary', 'kcse_secondary');--> statement-breakpoint
CREATE TYPE "public"."default_mode" AS ENUM('deep_dive', 'quickfire');--> statement-breakpoint
CREATE TYPE "public"."learning_goal" AS ENUM('deep_understanding', 'exam_readiness', 'both');--> statement-breakpoint
CREATE TYPE "public"."student_role" AS ENUM('student', 'admin');--> statement-breakpoint
CREATE TYPE "public"."session_mode" AS ENUM('deep_dive', 'quickfire');--> statement-breakpoint
CREATE TYPE "public"."quickfire_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "public"."quickfire_question_type" AS ENUM('multiple_choice');--> statement-breakpoint
CREATE TYPE "public"."quickfire_session_status" AS ENUM('in_progress', 'completed', 'abandoned', 'timed_out');--> statement-breakpoint
CREATE TABLE "curriculum_chunks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"grade" integer NOT NULL,
	"subject_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"content_type" "content_type" NOT NULL,
	"chunk_index" integer NOT NULL,
	"chunk_type" "chunk_type" DEFAULT 'text' NOT NULL,
	"chunk_text" text NOT NULL,
	"token_count" integer,
	"embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "curriculum_chunks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "curriculum_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"file_path" text NOT NULL,
	"file_hash" text NOT NULL,
	"grade" integer NOT NULL,
	"subject_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"content_type" "content_type" NOT NULL,
	"title" text,
	"storage_path" text,
	"file_size_bytes" integer,
	"pipeline_step" "pipeline_step" DEFAULT 'queued' NOT NULL,
	"chunk_count" integer,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curriculum_documents_file_path_unique" UNIQUE("file_path")
);
--> statement-breakpoint
ALTER TABLE "curriculum_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "curriculum_subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curriculum_subjects_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "curriculum_subjects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "curriculum_topic_subtopics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"name" text NOT NULL,
	"normalized_label" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "curriculum_topic_subtopics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "curriculum_topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_id" uuid NOT NULL,
	"grade" integer NOT NULL,
	"name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "curriculum_topics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "synthetic_qa_pairs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chunk_id" uuid NOT NULL,
	"grade" integer NOT NULL,
	"subject_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"content_type" "content_type" NOT NULL,
	"question" text NOT NULL,
	"ideal_answer" text NOT NULL,
	"blooms_level" integer DEFAULT 2 NOT NULL,
	"question_embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_synthetic_qa_pairs_notes_only" CHECK ("synthetic_qa_pairs"."content_type" = 'notes')
);
--> statement-breakpoint
ALTER TABLE "synthetic_qa_pairs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "student_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"email" text NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text,
	"school_name" text,
	"grade" integer,
	"curriculum_type" "curriculum_type",
	"learning_goal" "learning_goal",
	"default_mode" "default_mode",
	"role" "student_role" DEFAULT 'student' NOT NULL,
	"onboarding_completed_at" timestamp with time zone,
	"last_active_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "student_profiles_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "student_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "student_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"mode" "session_mode" NOT NULL,
	"grade" integer NOT NULL,
	"subject_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"subtopic_id" uuid,
	"title" text,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "student_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "conversation_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"idempotency_key" text,
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conversation_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "lesson_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"subject" text NOT NULL,
	"grade" integer NOT NULL,
	"duration_minutes" integer DEFAULT 40,
	"resources_needed" jsonb,
	"plan_type" text DEFAULT 'tutoring' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"scheduled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lesson_plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "student_workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "student_workspaces" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "workspace_chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"source_references" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workspace_chat_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "workspace_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"source_name" text NOT NULL,
	"source_type" text NOT NULL,
	"source_url" text,
	"content_text" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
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
	"subject" text NOT NULL,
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
ALTER TABLE "curriculum_chunks" ADD CONSTRAINT "curriculum_chunks_document_id_curriculum_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."curriculum_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_chunks" ADD CONSTRAINT "curriculum_chunks_subject_id_curriculum_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."curriculum_subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_chunks" ADD CONSTRAINT "curriculum_chunks_topic_id_curriculum_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."curriculum_topics"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_documents" ADD CONSTRAINT "curriculum_documents_subject_id_curriculum_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."curriculum_subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_documents" ADD CONSTRAINT "curriculum_documents_topic_id_curriculum_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."curriculum_topics"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_topic_subtopics" ADD CONSTRAINT "curriculum_topic_subtopics_topic_id_curriculum_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."curriculum_topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_topics" ADD CONSTRAINT "curriculum_topics_subject_id_curriculum_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."curriculum_subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "synthetic_qa_pairs" ADD CONSTRAINT "synthetic_qa_pairs_chunk_id_curriculum_chunks_id_fk" FOREIGN KEY ("chunk_id") REFERENCES "public"."curriculum_chunks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "synthetic_qa_pairs" ADD CONSTRAINT "synthetic_qa_pairs_subject_id_curriculum_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."curriculum_subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "synthetic_qa_pairs" ADD CONSTRAINT "synthetic_qa_pairs_topic_id_curriculum_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."curriculum_topics"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_sessions" ADD CONSTRAINT "student_sessions_subject_id_curriculum_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."curriculum_subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_sessions" ADD CONSTRAINT "student_sessions_topic_id_curriculum_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."curriculum_topics"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_sessions" ADD CONSTRAINT "student_sessions_subtopic_id_curriculum_topic_subtopics_id_fk" FOREIGN KEY ("subtopic_id") REFERENCES "public"."curriculum_topic_subtopics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_session_id_student_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."student_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_workspaces" ADD CONSTRAINT "student_workspaces_student_id_student_profiles_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_chat_messages" ADD CONSTRAINT "workspace_chat_messages_workspace_id_student_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."student_workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_sources" ADD CONSTRAINT "workspace_sources_workspace_id_student_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."student_workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quickfire_hints" ADD CONSTRAINT "quickfire_hints_question_id_quickfire_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."quickfire_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quickfire_questions" ADD CONSTRAINT "quickfire_questions_session_id_quickfire_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quickfire_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_curriculum_chunks_grade_subject_topic_type" ON "curriculum_chunks" USING btree ("grade","subject_id","topic_id","content_type");--> statement-breakpoint
CREATE INDEX "idx_curriculum_chunks_topic" ON "curriculum_chunks" USING btree ("topic_id");--> statement-breakpoint
CREATE INDEX "idx_curriculum_chunks_document" ON "curriculum_chunks" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "idx_curriculum_documents_grade_subject_topic" ON "curriculum_documents" USING btree ("grade","subject_id","topic_id");--> statement-breakpoint
CREATE INDEX "idx_curriculum_documents_content_type" ON "curriculum_documents" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "idx_curriculum_subjects_active" ON "curriculum_subjects" USING btree ("is_active","sort_order");--> statement-breakpoint
CREATE INDEX "idx_curriculum_topic_subtopics_topic" ON "curriculum_topic_subtopics" USING btree ("topic_id");--> statement-breakpoint
CREATE INDEX "idx_curriculum_topics_subject_grade" ON "curriculum_topics" USING btree ("subject_id","grade");--> statement-breakpoint
CREATE INDEX "idx_curriculum_topics_active" ON "curriculum_topics" USING btree ("is_active","sort_order");--> statement-breakpoint
CREATE INDEX "idx_qa_grade_subject_topic" ON "synthetic_qa_pairs" USING btree ("grade","subject_id","topic_id");--> statement-breakpoint
CREATE INDEX "idx_student_profiles_user_id" ON "student_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_student_profiles_email" ON "student_profiles" USING btree ("email");--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id" ON "student_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_user_created" ON "student_sessions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_sessions_taxonomy" ON "student_sessions" USING btree ("subject_id","topic_id");--> statement-breakpoint
CREATE INDEX "idx_messages_session" ON "conversation_messages" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_messages_session_created" ON "conversation_messages" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_messages_session_idempotency" ON "conversation_messages" USING btree ("session_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_lesson_plans_user_id" ON "lesson_plans" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_lesson_plans_user_subject" ON "lesson_plans" USING btree ("user_id","subject");--> statement-breakpoint
CREATE INDEX "idx_workspaces_student_id" ON "student_workspaces" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "idx_workspaces_created_at" ON "student_workspaces" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_workspace_messages_workspace_id" ON "workspace_chat_messages" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "idx_workspace_messages_created_at" ON "workspace_chat_messages" USING btree ("workspace_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_workspace_sources_workspace_id" ON "workspace_sources" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_hints_question" ON "quickfire_hints" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_questions_session" ON "quickfire_questions" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_questions_number" ON "quickfire_questions" USING btree ("session_id","question_number");--> statement-breakpoint
CREATE INDEX "idx_quickfire_sessions_user_id" ON "quickfire_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_quickfire_sessions_status" ON "quickfire_sessions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_quickfire_sessions_subject_grade" ON "quickfire_sessions" USING btree ("grade","subject");