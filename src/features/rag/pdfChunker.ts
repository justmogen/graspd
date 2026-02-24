/**
 * pdfChunker.ts
 *
 * Thin Node.js wrapper that delegates PDF parsing to a Python script
 * (scripts/python/parse_pdf.py) which uses Docling natively.
 *
 * Why Python for parsing?
 *   - Docling is a Python-only library — no npm equivalent
 *   - Pillow gives accurate image dimensions out of the box
 *   - The Python script is a self-contained CLI: PDF in → JSON out
 *
 * Everything else (embedding, DB writes, VLM captioning, retrieval)
 * stays in Node.js where the Vercel AI SDK + Drizzle ORM live.
 *
 * Install Python deps:  pip install -r scripts/python/requirements.txt
 */

import path from 'path';
import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

/**
 * Sidecar JSON path convention used by the Colab parse notebook.
 * Colab writes `<pdfPath>.docling.json` alongside each PDF in the curriculum folder.
 * If the sidecar exists, chunkPdf() skips the subprocess — GPU already did the work.
 */
function sidecarJsonPath(absolutePdfPath: string): string {
  return absolutePdfPath + '.docling.json';
}

export type ChunkType = 'text' | 'image' | 'table';

export interface TextChunk {
  chunkIndex: number;
  chunkType: ChunkType;
  chunkText: string;
  tokenCount: number;
  sectionHeading: string | null;
  strand: string | null;
  subStrand: string | null;
}

export interface ExtractedImage {
  /** Absolute path to extracted image file on disk */
  filePath: string;
  /** Page number (1-based) if available from Docling */
  pageNumber: number | null;
  /** Position within the page */
  imageIndex: number;
  /** MIME type */
  mimeType: string;
  /** Width in px (populated by Pillow in Python) */
  widthPx: number | null;
  /** Height in px (populated by Pillow in Python) */
  heightPx: number | null;
  /** File size in bytes */
  fileSizeBytes: number;
  /** The nearest section heading when the image was encountered */
  sectionHeading: string | null;
  /** The strand context from surrounding text */
  strand: string | null;
  /** The sub-strand context from surrounding text */
  subStrand: string | null;
}

export interface DoclingParseResult {
  textChunks: TextChunk[];
  images: ExtractedImage[];
  /** Path to the temporary Docling output directory (caller should clean up) */
  outputDir: string;
}

// ─── Config ──────────────────────────────────────────────────────────────────

/** 10 minutes — lesson plan PDFs with heavy OCR can exceed 3 min */
const PYTHON_TIMEOUT_MS = 600_000;

/** Resolve paths from project root (works whether running from src/ or dist/) */
const SCRIPTS_DIR = path.resolve(process.cwd(), 'scripts/python');
const PYTHON_SCRIPT = path.join(SCRIPTS_DIR, 'parse_pdf.py');
const PYTHON_BIN = path.join(SCRIPTS_DIR, '.venv', 'bin', 'python3');

// ─── Main export ─────────────────────────────────────────────────────────────

/**
 * Parse a PDF using Docling (via Python subprocess) and return
 * semantic text chunks + extracted images with metadata.
 *
 * The caller is responsible for:
 *   1. Captioning images via VLM (imageCaptioner.ts)
 *   2. Embedding both text chunks and image captions (embedder.ts)
 *   3. Cleaning up `result.outputDir` when done
 */
export async function chunkPdf(filePath: string): Promise<DoclingParseResult> {
  const absolutePath = path.resolve(filePath);

  // ── Fast path: use pre-parsed Colab sidecar JSON if available ─────────────
  const sidecar = sidecarJsonPath(absolutePath);
  const hasSidecar = await fs.access(sidecar).then(() => true).catch(() => false);

  let stdout: string;
  if (hasSidecar) {
    console.log(`[pdfChunker] Using Colab sidecar: ${path.basename(sidecar)}`);
    stdout = await fs.readFile(sidecar, 'utf8');
  } else {
    // ── Slow path: spawn Python/Docling subprocess ──────────────────────────
    try {
      const result = await execFileAsync(PYTHON_BIN, [PYTHON_SCRIPT, absolutePath], {
        timeout: PYTHON_TIMEOUT_MS,
        maxBuffer: 100 * 1024 * 1024, // 100 MB for large JSON output
      });
      stdout = result.stdout;

      if (result.stderr) {
        // Python warnings (e.g. Docling model downloads) go to stderr — non-fatal
        console.warn(`[pdfChunker] Python stderr for ${path.basename(filePath)}:\n${result.stderr.slice(0, 500)}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`[pdfChunker] Python parse_pdf.py failed for ${filePath}: ${msg.slice(0, 500)}`);
    }
  }

  // Parse the JSON output from the Python script
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error(
      `[pdfChunker] Failed to parse JSON from Python script. ` +
      `First 200 chars of stdout: ${stdout.slice(0, 200)}`,
    );
  }

  if (parsed.error) {
    throw new Error(`[pdfChunker] Python error: ${parsed.error}`);
  }

  // Validate and cast the output
  const textChunks = (parsed.textChunks as TextChunk[]) ?? [];
  const images = (parsed.images as ExtractedImage[]) ?? [];
  const outputDir = (parsed.outputDir as string) ?? '';

  console.log(
    `[pdfChunker] ${path.basename(filePath)}: ${textChunks.length} text chunks, ${images.length} images`,
  );

  return { textChunks, images, outputDir };
}
