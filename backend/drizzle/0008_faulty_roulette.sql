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
ALTER TABLE "student_workspaces" ADD CONSTRAINT "student_workspaces_student_id_student_profiles_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_chat_messages" ADD CONSTRAINT "workspace_chat_messages_workspace_id_student_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."student_workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_sources" ADD CONSTRAINT "workspace_sources_workspace_id_student_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."student_workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_workspaces_student_id" ON "student_workspaces" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "idx_workspaces_created_at" ON "student_workspaces" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_workspace_messages_workspace_id" ON "workspace_chat_messages" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "idx_workspace_messages_created_at" ON "workspace_chat_messages" USING btree ("workspace_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_workspace_sources_workspace_id" ON "workspace_sources" USING btree ("workspace_id");