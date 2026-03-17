ALTER TABLE "lesson_plans" ALTER COLUMN "status" SET DEFAULT 'active';--> statement-breakpoint
ALTER TABLE "lesson_plans" ADD COLUMN "scheduled_at" timestamp with time zone;