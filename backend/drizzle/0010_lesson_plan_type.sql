-- Add plan_type column to lesson_plans table (tutoring | quickfire | exam | general)
ALTER TABLE "lesson_plans" ADD COLUMN "plan_type" text DEFAULT 'tutoring' NOT NULL;
