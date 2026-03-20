-- Remove parser-only code/confidence fields from chunk + derived-subtopic storage.

ALTER TABLE curriculum_chunks DROP COLUMN IF EXISTS subtopic_code CASCADE;
ALTER TABLE curriculum_chunks DROP COLUMN IF EXISTS parse_confidence CASCADE;

ALTER TABLE curriculum_topic_subtopics DROP COLUMN IF EXISTS code CASCADE;

DROP INDEX IF EXISTS idx_curriculum_topic_subtopics_code;
DROP TYPE IF EXISTS parse_confidence;
