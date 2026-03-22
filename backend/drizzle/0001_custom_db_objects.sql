-- Preserve custom SQL objects not represented directly by schema generation.

-- pgvector ANN index for cosine similarity retrieval.
CREATE INDEX IF NOT EXISTS idx_chunks_embedding
  ON curriculum_chunks
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 128);

-- Generated tsvector column + GIN index for hybrid full-text retrieval.
ALTER TABLE curriculum_chunks
  ADD COLUMN IF NOT EXISTS chunk_tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('english', chunk_text)) STORED;

CREATE INDEX IF NOT EXISTS idx_chunks_tsv
  ON curriculum_chunks
  USING gin (chunk_tsv);

-- Cleanup orphaned profile when auth user is deleted.
CREATE OR REPLACE FUNCTION public.handle_auth_user_deleted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.student_profiles
  WHERE user_id = OLD.id::text;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;

CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_deleted();
