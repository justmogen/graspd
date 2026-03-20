-- Drop legacy topic/subtopic FK columns from strand-first RAG tables.
-- Taxonomy tables are retained for admin-managed catalogs.

ALTER TABLE curriculum_documents DROP COLUMN IF EXISTS topic_id CASCADE;
ALTER TABLE curriculum_documents DROP COLUMN IF EXISTS subtopic_id CASCADE;

ALTER TABLE curriculum_chunks DROP COLUMN IF EXISTS topic_id CASCADE;
ALTER TABLE curriculum_chunks DROP COLUMN IF EXISTS subtopic_id CASCADE;

ALTER TABLE synthetic_qa_pairs DROP COLUMN IF EXISTS topic_id CASCADE;
ALTER TABLE synthetic_qa_pairs DROP COLUMN IF EXISTS subtopic_id CASCADE;

DROP INDEX IF EXISTS idx_curriculum_documents_topic;
DROP INDEX IF EXISTS idx_curriculum_chunks_topic;
