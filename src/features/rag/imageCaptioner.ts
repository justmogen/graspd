/**
 * imageCaptioner.ts
 *
 * Generates rich text captions for images extracted from curriculum PDFs.
 *
 * Strategy: "Caption → Embed" pattern (state-of-the-art for mixed-modal RAG)
 *
 *   1. Read the extracted image from disk.
 *   2. Send it to a Vision Language Model (GPT-4o-mini) with curriculum context.
 *   3. Get back a structured caption:  description + educational tags.
 *   4. The caption text becomes the `chunkText` of an image-type chunk.
 *   5. That chunkText is embedded with text-embedding-3-small like any other chunk.
 *
 * Why caption-then-embed instead of CLIP/multimodal embeddings?
 *   - OpenAI text-embedding-3-small gives 1536-dim text vectors.
 *   - CLIP gives 512-dim vision vectors in a DIFFERENT vector space.
 *   - You can't mix CLIP and text embeddings in the same pgvector column.
 *   - Captioning lets us keep ONE unified vector space (text) for everything.
 *   - When a student asks "show me soil erosion", the query embedding matches
 *     the captioned text "Diagram showing soil erosion by water on a hillside…"
 *   - This is simpler, cheaper, and more accurate for educational content.
 *
 * The raw image file is also stored in Supabase Storage so the frontend
 * can display it inline when the chunk is retrieved.
 */

import fs from 'fs/promises';
import { generateText, Output } from 'ai';
import { visionModel } from './models.js';
import { z } from 'zod';
import type { ExtractedImage } from './pdfChunker.js';

// ─── Output types ────────────────────────────────────────────────────────────

export interface CaptionedImage {
  /** Original extracted image metadata */
  source: ExtractedImage;
  /** VLM-generated descriptive caption (becomes chunkText) */
  caption: string;
  /** Structured tags for filtering */
  tags: string[];
  /** base64-encoded image data (for Supabase Storage upload) */
  base64Data: string;
}

// ─── Zod schema for structured VLM output ────────────────────────────────────

const CaptionSchema = z.object({
  caption: z.string().describe(
    'A detailed educational description of the image (2-4 sentences). ' +
    'Describe what the image shows, its educational purpose, and key visual elements. ' +
    'Use language appropriate for Kenyan CBC students.',
  ),
  tags: z.array(z.string()).min(1).max(8).describe(
    'Searchable tags: topic keywords, image type (diagram/photo/chart/map/illustration), ' +
    'and the CBC concept depicted.',
  ),
  imageType: z.enum([
    'diagram', 'photograph', 'chart', 'map', 'illustration',
    'table', 'graph', 'flowchart', 'other',
  ]).describe('The visual category of this image.'),
});

// ─── Config ──────────────────────────────────────────────────────────────────

const MAX_IMAGE_SIZE   = 5 * 1024 * 1024;  // 5MB limit for API
const MIN_IMAGE_SIZE   = 5_000;            // <5KB = decorative borders, bullets, icons
const MIN_DIMENSION    = 80;               // px — logos & tiny icons are usually <80px
// Gemini free tier: 15 RPM. Each retry must wait for the full RPM window to reset.
// The API itself asks for ~41s on a 429 — we use 45s to be safe.
const RETRY_LIMIT      = 3;
const RETRY_DELAY_MS   = 45_000;  // 45s — matches Gemini's retryDelay hint

const RETRY_MS = RETRY_DELAY_MS;

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Skip images that are too small, too large, or below minimum dimensions. */
function shouldSkip(img: ExtractedImage): boolean {
  if (img.fileSizeBytes > MAX_IMAGE_SIZE) {
    console.warn(`[captioner] Skipping oversized image: ${img.filePath} (${img.fileSizeBytes} bytes)`);
    return true;
  }
  if (img.fileSizeBytes < MIN_IMAGE_SIZE) return true;
  if ((img.widthPx ?? 0) < MIN_DIMENSION || (img.heightPx ?? 0) < MIN_DIMENSION) return true;
  return false;
}

/** Build a curriculum context string from image metadata. */
function buildContext(img: ExtractedImage): string {
  const parts: string[] = [];
  if (img.sectionHeading) parts.push(`Section: ${img.sectionHeading}`);
  if (img.strand) parts.push(`Strand: ${img.strand}`);
  if (img.subStrand) parts.push(`Sub-strand: ${img.subStrand}`);
  parts.push(`Page ${img.pageNumber}`);
  return parts.join(' | ');
}

// ─── Main export ─────────────────────────────────────────────────────────────

/** Caption a single image. Returns null for skipped or failed images. */
export async function captionImage(image: ExtractedImage): Promise<CaptionedImage | null> {
  if (shouldSkip(image)) return null;

  const imageBuffer = await fs.readFile(image.filePath);
  const base64Data = imageBuffer.toString('base64');
  const dataUri = `data:${image.mimeType};base64,${base64Data}`;
  const context = buildContext(image);

  for (let attempt = 1; attempt <= RETRY_LIMIT; attempt++) {
    try {
      const { output } = await generateText({
        model: visionModel,
        maxRetries: 0,
        output: Output.object({ schema: CaptionSchema }),
        messages: [{
          role: 'user',
          content: [
            {
              type: 'text',
              text: `You are captioning an image from a Kenyan CBC curriculum document.

CONTEXT: ${context}

Describe this image for educational search. Be specific (e.g. "diagram of soil layers" not "a picture"). Include concept names students might search for. Use Kenyan terminology where relevant.`,
            },
            { type: 'image', image: dataUri },
          ],
        }],
      });

      return {
        source: image,
        caption: output!.caption,
        tags: [...output!.tags, output!.imageType],
        base64Data,
      };
    } catch (err) {
      if (attempt >= RETRY_LIMIT) {
        console.error(`[captioner] Failed after ${RETRY_LIMIT} retries: ${image.filePath}`, err);
        return null;
      }
      console.warn(`[captioner] Retry ${attempt} for ${image.filePath}`);
      await sleep(RETRY_MS * attempt);
    }
  }
  return null;
}

/** Caption all extracted images sequentially (Gemini free tier: 15 RPM). */
export async function captionAllImages(images: ExtractedImage[]): Promise<CaptionedImage[]> {
  const results: CaptionedImage[] = [];

  for (let i = 0; i < images.length; i++) {
    const result = await captionImage(images[i]!);
    if (result) {
      results.push(result);
    }
  }

  return results;
}
