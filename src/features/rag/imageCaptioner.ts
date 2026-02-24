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
// Gemini free tier: 15 RPM. Each retry must wait for the full RPM window to reset.
// The API itself asks for ~41s on a 429 — we use 45s to be safe.
const RETRY_LIMIT      = 3;
const RETRY_DELAY_MS   = 45_000;  // 45s — matches Gemini's retryDelay hint

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function mimeToDataUri(base64: string, mime: string): string {
  return `data:${mime};base64,${base64}`;
}

// ─── Main export ─────────────────────────────────────────────────────────────

/**
 * Caption a single extracted image using a Vision Language Model.
 *
 * @param image          ExtractedImage from pdfChunker
 * @param contextHint    Surrounding text context (e.g. section heading + strand)
 *                       to help the VLM caption more accurately.
 */
export async function captionImage(
  image: ExtractedImage,
  contextHint: string = '',
): Promise<CaptionedImage | null> {
  // Skip tiny images (likely decorative borders, bullets, etc.)
  if (image.fileSizeBytes < 2048) {
    console.log(`[captioner] SKIP tiny image (${image.fileSizeBytes}B): ${image.filePath}`);
    return null;
  }

  // Skip oversized images
  if (image.fileSizeBytes > MAX_IMAGE_SIZE) {
    console.warn(`[captioner] SKIP oversized image (${image.fileSizeBytes}B): ${image.filePath}`);
    return null;
  }

  const imageBuffer = await fs.readFile(image.filePath);
  const base64Data = imageBuffer.toString('base64');
  const dataUri = mimeToDataUri(base64Data, image.mimeType);

  const sectionInfo = [
    image.sectionHeading && `Section: ${image.sectionHeading}`,
    image.strand && `Strand: ${image.strand}`,
    image.subStrand && `Sub-Strand: ${image.subStrand}`,
    contextHint,
  ].filter(Boolean).join('\n');

  let attempt = 0;
  while (attempt <= RETRY_LIMIT) {
    try {
      const { output } = await generateText({
        model: visionModel,
        maxRetries: 0,  // Disable SDK's own retry — our loop handles it with the correct 45s delay
        output: Output.object({ schema: CaptionSchema }),
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `You are captioning an image from a Kenyan CBC curriculum document.

CONTEXT (from surrounding text):
${sectionInfo || '(no context available)'}

Describe this image for educational search and retrieval. Your caption will be embedded and used to find this image when students search for related concepts.

RULES:
- Be specific about what the image depicts (e.g. "diagram of soil layers" not just "a picture")
- Include educational concept names that a student might search for
- Mention visual elements useful for learning (arrows, labels, colour coding)
- Use Kenyan-appropriate terminology where relevant
- Tags should include the topic, image type, and key concepts shown`,
              },
              {
                type: 'image',
                image: dataUri,
              },
            ],
          },
        ],
      });

      const obj = output!;
      return {
        source: image,
        caption: obj.caption,
        tags: [...obj.tags, obj.imageType],
        base64Data,
      };
    } catch (err) {
      attempt++;
      if (attempt > RETRY_LIMIT) {
        console.error(`[captioner] FAIL after ${RETRY_LIMIT} retries: ${image.filePath}`, err);
        return null;
      }
      console.warn(`[captioner] Retry ${attempt} for ${image.filePath}`);
      await sleep(RETRY_DELAY_MS * attempt);
    }
  }

  return null;
}

/**
 * Caption all images from a Docling parse result.
 * Sequential (CONCURRENCY=1) to stay well under the Gemini free-tier 15 RPM limit.
 * 3 concurrent requests × multiple docs in a pipeline would burst past the limit.
 */
const CONCURRENCY = 1;

export async function captionAllImages(
  images: ExtractedImage[],
): Promise<CaptionedImage[]> {
  const results: CaptionedImage[] = [];
  let completed = 0;

  // Process images in batches of CONCURRENCY
  for (let i = 0; i < images.length; i += CONCURRENCY) {
    const batch = images.slice(i, i + CONCURRENCY);
    const settled = await Promise.allSettled(
      batch.map((img) => captionImage(img)),
    );

    for (const outcome of settled) {
      completed++;
      if (outcome.status === 'fulfilled' && outcome.value) {
        results.push(outcome.value);
        console.log(
          `[captioner] ✓ ${completed}/${images.length} — ` +
          `${outcome.value.tags.join(', ').slice(0, 60)}`,
        );
      }
    }
  }

  return results;
}
