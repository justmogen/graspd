-- 0002_foundation_indexes.sql
-- Custom database features that Drizzle Kit cannot express in TypeScript schema:
--   1. HNSW index for pgvector cosine similarity (requires pgvector-specific ops class)
--   2. Generated tsvector column for full-text search
--   3. GIN index on the tsvector column
--
-- All statements use IF NOT EXISTS — fully idempotent, safe to re-run.

-- pgvector HNSW index for fast cosine-similarity ANN search.
-- m=16 (max connections per layer) and ef_construction=128 are well-tested defaults
-- for 1024-dim embeddings at this scale. Adjust ef_search at query time if needed.
CREATE INDEX IF NOT EXISTS idx_chunks_embedding
  ON curriculum_chunks
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 128);

-- Generated tsvector column for hybrid full-text search.
-- GENERATED ALWAYS AS ... STORED: Postgres maintains this automatically on insert/update.
-- Drizzle cannot express generated columns on custom types, so this lives here.
ALTER TABLE curriculum_chunks
  ADD COLUMN IF NOT EXISTS chunk_tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('english', chunk_text)) STORED;

-- GIN index on the tsvector column — required for performant FTS queries.
CREATE INDEX IF NOT EXISTS idx_chunks_tsv
  ON curriculum_chunks
  USING gin (chunk_tsv);
