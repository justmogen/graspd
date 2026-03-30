export {
  retrieveContext,
  type RetrievalInput,
  type RetrievedChunk,
  type RetrievalResult,
  type RetrievalWideningLevel,
} from '../../features/rag/retriever.ts';
export {
  rewriteQuery,
  type QueryRewriteResult,
  type ConversationMessage,
  type InteractionIntent,
} from '../../features/rag/queryRewriter.ts';
export { buildSystemPrompt, type PromptBuildInput } from '../../features/rag/promptBuilder.ts';
export {
  ingestSingleDocument,
  type IngestDocumentOpts,
  type IngestDocumentResult,
} from '../../features/rag/ingestDocument.ts';
