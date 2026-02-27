/**
 * models.ts — Central AI model registry.
 *
 * SWAP MODELS IN ONE PLACE. Nothing else changes.
 *
 * Provider roles:
 *   Cohere  → embeddings (embed-v4.0, 1024-dim, 128K context)
 *           → re-ranking (rerank-v3.5) for precision boost.
 *   Google  → chat / tutoring (gemini-2.0-flash — 15 RPM free tier)
 *           → vision / image captioning (same model)
 *   Groq    → QA generation (llama-3.3-70b — 30 RPM free tier)
 *
 * Env vars:
 *   COHERE_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY, GROQ_API_KEY
 */

import { cohere } from '@ai-sdk/cohere';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';

// ─── Embeddings (Cohere embed-v4.0, 1024-dim, 128K context) ──────────────────
export const embeddingModel = cohere.embedding('embed-v4.0');
export const EMBEDDING_DIMENSIONS = 1024;

// ─── Re-ranking (Cohere Rerank v3.5) ─────────────────────────────────────────
export const RERANK_MODEL = 'rerank-v3.5';

// ─── Vision (Gemini 2.0 Flash — image captioning) ────────────────────────────
export const visionModel = google('gemini-2.0-flash');

// ─── Chat / Tutoring (Gemini 2.0 Flash — streaming Socratic responses) ──────
export const chatModel = google('gemini-2.0-flash');

// ─── QA Generation (Groq llama-3.3-70b — bulk synthetic question gen) ────────
export const textModel = groq('llama-3.3-70b-versatile');
