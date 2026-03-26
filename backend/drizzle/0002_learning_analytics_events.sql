CREATE TABLE IF NOT EXISTS "learning_analytics_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" text NOT NULL,
  "client_event_id" text NOT NULL,
  "event_name" text NOT NULL,
  "event_category" text NOT NULL,
  "session_id" uuid,
  "subject_id" uuid,
  "grade" integer,
  "occurred_at" timestamp with time zone NOT NULL,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "learning_analytics_events" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "learning_analytics_events"
  ADD CONSTRAINT "learning_analytics_events_session_id_student_sessions_id_fk"
  FOREIGN KEY ("session_id") REFERENCES "public"."student_sessions"("id")
  ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "learning_analytics_events"
  ADD CONSTRAINT "learning_analytics_events_subject_id_curriculum_subjects_id_fk"
  FOREIGN KEY ("subject_id") REFERENCES "public"."curriculum_subjects"("id")
  ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ux_learning_analytics_user_client_event"
  ON "learning_analytics_events" USING btree ("user_id", "client_event_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_learning_analytics_user_received"
  ON "learning_analytics_events" USING btree ("user_id", "received_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_learning_analytics_session_event"
  ON "learning_analytics_events" USING btree ("session_id", "event_name");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_learning_analytics_category"
  ON "learning_analytics_events" USING btree ("event_category");
