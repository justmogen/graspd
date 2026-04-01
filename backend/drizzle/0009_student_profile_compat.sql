-- Backfill legacy student_profiles schemas that predate onboarding goal/mode fields.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'learning_goal' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."learning_goal" AS ENUM('deep_understanding', 'exam_readiness', 'both');
  END IF;
END
$$;--> statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'default_mode' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."default_mode" AS ENUM('deep_dive', 'quickfire');
  END IF;
END
$$;--> statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'student_role' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."student_role" AS ENUM('student', 'admin');
  END IF;
END
$$;--> statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'curriculum_type' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE "public"."curriculum_type" AS ENUM('cbc_primary', 'cbc_junior_secondary', 'kcse_secondary');
  END IF;
END
$$;--> statement-breakpoint

ALTER TABLE IF EXISTS "student_profiles"
  ADD COLUMN IF NOT EXISTS "curriculum_type" "curriculum_type",
  ADD COLUMN IF NOT EXISTS "learning_goal" "learning_goal",
  ADD COLUMN IF NOT EXISTS "default_mode" "default_mode",
  ADD COLUMN IF NOT EXISTS "role" "student_role" DEFAULT 'student' NOT NULL,
  ADD COLUMN IF NOT EXISTS "onboarding_completed_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "last_active_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;