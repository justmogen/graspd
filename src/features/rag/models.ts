/**
 * models.ts — Central AI model registry.
 *
 * SWAP MODELS IN ONE PLACE. Nothing else changes.
 *
 * Provider roles:
 *   Cohere  → embeddings (embed-multilingual-v3.0, 1024-dim)
 *             Best Kiswahili coverage of any free-tier embedding model.
 *   Google  → vision only (gemini-2.0-flash, --skip-images to bypass)
 *             Free tier: 15 RPM / 1500 RPD.
 *   Groq    → all text LLM tasks (llama-3.3-70b-versatile)
 *             Free tier: 30 RPM / 14,400 RPD — 10× more headroom than Gemini.
 *
 * Env vars required:
 *   COHERE_API_KEY               — https://dashboard.cohere.com/api-keys
 *   GOOGLE_GENERATIVE_AI_API_KEY — https://aistudio.google.com/apikey
 *   GROQ_API_KEY                 — https://console.groq.com/keys
 */

import { cohere } from '@ai-sdk/cohere';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';

// ─── Embeddings ───────────────────────────────────────────────────────────────
// Cohere embed-multilingual-v3.0 — 1024-dim, 100+ languages incl. Kiswahili.
// To switch: swap model name here, update vector dimensions in schema.ts + db:push.
export const embeddingModel = cohere.embedding('embed-multilingual-v3.0');

/** Dimensions of embeddingModel output. Must match schema.ts vector columns. */
export const EMBEDDING_DIMENSIONS = 1024;

// ─── Vision LLM (image captioning) ───────────────────────────────────────────
// Gemini 2.0 Flash — only used when --skip-images is NOT set.
export const visionModel = google('gemini-2.0-flash');

// ─── Text LLM (QA generation + tutoring chat) ────────────────────────────────
// Switched from Gemini after RESOURCE_EXHAUSTED (daily limit: 0).
// Groq free tier: 30 RPM / 14,400 RPD / 6,000 tokens/min.
export const textModel = groq('llama-3.3-70b-versatile');
export const chatModel = groq('llama-3.3-70b-versatile');
