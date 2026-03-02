import { cohere } from '@ai-sdk/cohere';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';

// Embeddings (Cohere embed-v4.0, 1024-dim, 128K context)
export const embeddingModel = cohere.embedding('embed-v4.0');
export const EMBEDDING_DIMENSIONS = 1024;

export const RERANK_MODEL = 'rerank-v3.5';

export const visionModel = google('gemini-2.0-flash');
export const chatModel = groq('llama-3.3-70b-versatile');
export const textModel = groq('llama-3.3-70b-versatile');
