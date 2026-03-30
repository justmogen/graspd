export { default as db, pool } from '../db/client.ts';
export {
  chatModel,
  textModel,
  visionModel,
  embeddingModel,
  EMBEDDING_DIMENSIONS,
  RERANK_MODEL,
} from '../features/rag/models.ts';
export { embedAndStoreChunks, type EmbedResult } from '../features/rag/embedder.ts';
export { supabase, uploadPdf, downloadPdf, PDF_BUCKET } from '../lib/supabase.ts';
