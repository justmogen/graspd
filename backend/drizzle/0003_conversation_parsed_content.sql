ALTER TABLE "conversation_messages"
ADD COLUMN IF NOT EXISTS "parsed_content" text;
