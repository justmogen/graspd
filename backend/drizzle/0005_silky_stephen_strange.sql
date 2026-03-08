CREATE TYPE "public"."session_mode" AS ENUM('deep_dive', 'quickfire');--> statement-breakpoint
CREATE TABLE "student_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"mode" "session_mode" NOT NULL,
	"grade" integer NOT NULL,
	"subject" "subject" NOT NULL,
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
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conversation_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_session_id_student_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."student_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id" ON "student_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_user_created" ON "student_sessions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_messages_session" ON "conversation_messages" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_messages_session_created" ON "conversation_messages" USING btree ("session_id","created_at");