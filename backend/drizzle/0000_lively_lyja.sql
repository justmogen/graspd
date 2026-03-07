-- Idempotent: safe to run even if objects already exist (DB was bootstrapped via db:push).
-- All CREATE TYPE statements use DO $$ exception blocks (PostgreSQL has no CREATE TYPE IF NOT EXISTS).
-- All CREATE TABLE / INDEX statements use IF NOT EXISTS.

DO $$ BEGIN CREATE TYPE "public"."chunk_type" AS ENUM('text', 'image', 'table'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."content_type" AS ENUM('curriculum_design', 'notes', 'scheme_of_work', 'lesson_plan', 'knec_exam', 'knec_scoring_guide'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."embed_status" AS ENUM('pending', 'embedded', 'failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."parse_status" AS ENUM('pending', 'parsed', 'failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."pipeline_step" AS ENUM('uploading', 'queued', 'parsing', 'chunked', 'captioning', 'embedding', 'qa_generating', 'done', 'failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."subject" AS ENUM('mathematics', 'english', 'kiswahili', 'integrated_science', 'social_studies', 'agriculture_and_nutrition', 'creative_arts_and_sports', 'pre_technical_studies', 'cre', 'ire', 'hre', 'general'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "curriculum_chunks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"grade" integer NOT NULL,
	"subject" "subject" NOT NULL,
	"content_type" "content_type" NOT NULL,
	"term" integer,
	"year" integer,
	"chunk_index" integer NOT NULL,
	"chunk_type" "chunk_type" DEFAULT 'text' NOT NULL,
	"chunk_text" text NOT NULL,
	"token_count" integer,
	"section_heading" text,
	"strand" text,
	"sub_strand" text,
	"image_id" uuid,
	"embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "curriculum_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"file_path" text NOT NULL,
	"file_hash" text NOT NULL,
	"grade" integer NOT NULL,
	"subject" "subject" NOT NULL,
	"content_type" "content_type" NOT NULL,
	"term" integer,
	"year" integer,
	"title" text,
	"storage_path" text,
	"parse_status" "parse_status" DEFAULT 'pending' NOT NULL,
	"embed_status" "embed_status" DEFAULT 'pending' NOT NULL,
	"pipeline_step" "pipeline_step" DEFAULT 'queued' NOT NULL,
	"chunk_count" integer,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curriculum_documents_file_path_unique" UNIQUE("file_path")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "curriculum_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"page_number" integer,
	"image_index" integer NOT NULL,
	"storage_path" text,
	"mime_type" text DEFAULT 'image/png' NOT NULL,
	"width_px" integer,
	"height_px" integer,
	"file_size_bytes" integer,
	"caption" text NOT NULL,
	"tags" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "synthetic_qa_pairs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chunk_id" uuid NOT NULL,
	"grade" integer NOT NULL,
	"subject" "subject" NOT NULL,
	"content_type" "content_type" NOT NULL,
	"strand" text,
	"sub_strand" text,
	"question" text NOT NULL,
	"ideal_answer" text NOT NULL,
	"blooms_level" integer DEFAULT 2 NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"question_embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "curriculum_chunks" ADD CONSTRAINT "curriculum_chunks_document_id_curriculum_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."curriculum_documents"("id") ON DELETE cascade ON UPDATE no action NOT DEFERRABLE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "curriculum_images" ADD CONSTRAINT "curriculum_images_document_id_curriculum_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."curriculum_documents"("id") ON DELETE cascade ON UPDATE no action NOT DEFERRABLE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN ALTER TABLE "synthetic_qa_pairs" ADD CONSTRAINT "synthetic_qa_pairs_chunk_id_curriculum_chunks_id_fk" FOREIGN KEY ("chunk_id") REFERENCES "public"."curriculum_chunks"("id") ON DELETE cascade ON UPDATE no action NOT DEFERRABLE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_curriculum_chunks_grade_subject_type" ON "curriculum_chunks" USING btree ("grade","subject","content_type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_curriculum_chunks_document" ON "curriculum_chunks" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_curriculum_documents_grade_subject" ON "curriculum_documents" USING btree ("grade","subject");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_curriculum_documents_content_type" ON "curriculum_documents" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_images_document" ON "curriculum_images" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_qa_grade_subject" ON "synthetic_qa_pairs" USING btree ("grade","subject");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_qa_strand" ON "synthetic_qa_pairs" USING btree ("strand","sub_strand");