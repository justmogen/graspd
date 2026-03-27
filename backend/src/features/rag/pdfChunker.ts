/** Parse PDFs via LlamaCloud v2 API → split into semantic markdown chunks. */

import { createReadStream } from 'node:fs';
import { basename, dirname } from 'node:path';
import { LlamaCloud, toFile } from '@llamaindex/llama-cloud';
import { estimateTokens } from './utils.ts';

export interface TextChunk {
  chunkIndex: number;
  chunkType: 'text' | 'table';
  chunkText: string;
  tokenCount: number;
  sectionHeading: string | null;
  strand: string | null;
  subStrand: string | null;
}

export interface ChunkResult {
  textChunks: TextChunk[];
  outputDir: string;
}

// ─── LlamaCloud client ──────────────────────────────────────────────────────

const apiKey = process.env.LLAMAPARSE_API_KEY;
if (!apiKey) throw new Error('LLAMAPARSE_API_KEY is not set');

const client = new LlamaCloud({ apiKey });

// ─── Markdown → Chunks ──────────────────────────────────────────────────────

const MAX_CHUNK_TOKENS = 1_500;

function normalizeSubstrandHeading(heading: string): { label: string | null } {
  const raw = heading.trim();

  // Substrand 1.2 Title / Sub-strand 1.2 Title
  const prefixed = raw.match(/^sub[-\s]?strand\s+(\d+\.\d+)\s*[:\-]?\s*(.*)$/i);
  if (prefixed) {
    const number = prefixed[1]?.trim();
    const tail = (prefixed[2] ?? '').trim();
    return { label: tail ? `${number} ${tail}` : number || raw };
  }

  // 1.2 Title
  const numbered = raw.match(/^(\d+\.\d+)\s+(.+)$/);
  if (numbered) {
    const number = numbered[1]?.trim();
    const title = (numbered[2] ?? '').trim();
    return { label: title ? `${number} ${title}` : number || raw };
  }

  return { label: raw || null };
}

function inferSubstrandFromBody(body: string): string | null {
  const firstMeaningfulLine = body
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0 && !line.startsWith('#'));

  if (!firstMeaningfulLine) return null;

  const numbered = firstMeaningfulLine.match(/^(\d+\.\d+)\s+(.{2,160})$/);
  if (!numbered) return null;

  const number = numbered[1]?.trim();
  const title = numbered[2]?.trim();
  if (!number || !title) return null;
  return `${number} ${title}`;
}

/** Split markdown by heading hierarchy. Large sections are sub-split at paragraph breaks. */
function toChunks(md: string): TextChunk[] {
  const sections = md
    .replace(/\r\n/g, '\n')
    .split(/(?=^#{1,4}\s)/m)
    .filter((s) => s.trim());

  let strand: string | null = null;
  let subStrand: string | null = null;
  let idx = 0;
  const chunks: TextChunk[] = [];

  const push = (text: string, heading: string | null) => {
    chunks.push({
      chunkIndex: idx++,
      chunkType: 'text',
      chunkText: text,
      tokenCount: estimateTokens(text),
      sectionHeading: heading,
      strand,
      subStrand,
    });
  };

  for (const section of sections) {
    const m = section.match(/^(#{1,4})\s+(.+)/m);
    const heading = m?.[2]?.trim() ?? null;
    const level = m?.[1]?.length ?? 0;

    // Heading level → curriculum hierarchy mapping:
    //   #  (1) → strand      (e.g. "Numbers and Algebra")
    //   ## (2) → subStrand   (e.g. "Prime Numbers")
    //   ### (3) → sectionHeading only — strand/subStrand inherited
    //   #### (4) → sectionHeading only — stand/subStrand inherited
    if (level === 1) {
      strand = heading;
      subStrand = null;
    } else if (level === 2) {
      if (heading) {
        const normalized = normalizeSubstrandHeading(heading);
        subStrand = normalized.label;
      } else {
        subStrand = null;
      }
    }

    const body = section.replace(/^#{1,4}\s+.+\n?/, '').trim();
    if (!body) continue;

    const inferredSubStrand = subStrand ?? inferSubstrandFromBody(body);
    const subStrandBeforeSection = subStrand;
    if (inferredSubStrand) {
      subStrand = inferredSubStrand;
    }

    if (estimateTokens(body) <= MAX_CHUNK_TOKENS) {
      push(body, heading);
      subStrand = subStrandBeforeSection;
      continue;
    }

    // Sub-split oversized sections at paragraph boundaries
    let buffer = '';
    for (const para of body.split(/\n{2,}/).filter((p) => p.trim())) {
      const candidate = buffer ? `${buffer}\n\n${para}` : para;
      if (estimateTokens(candidate) > MAX_CHUNK_TOKENS && buffer) {
        push(buffer.trim(), heading);
        buffer = para;
      } else {
        buffer = candidate;
      }
    }
    if (buffer.trim()) push(buffer.trim(), heading);
    subStrand = subStrandBeforeSection;
  }

  return chunks;
}

export async function chunkPdf(absolutePath: string): Promise<ChunkResult> {
  const filename = basename(absolutePath);

  const uploadedFile = await client.files.create({
    file: await toFile(createReadStream(absolutePath), filename, { type: 'application/pdf' }),
    purpose: 'parse',
  });

  let fullMarkdown: string;

  try {
    const result = await client.parsing.parse(
      {
        file_id: uploadedFile.id,
        tier: 'agentic',
        version: 'latest',
        expand: ['markdown'],
        agentic_options: {
          custom_prompt:
            'Extract CBC curriculum content faithfully. ' +
            'Preserve all headings (# / ## / ###), bullet lists, numbered lists, and tables as Markdown. ' +
            'Do not summarise — extract verbatim.',
        },
        output_options: { markdown: { tables: { output_tables_as_markdown: true } } },
      },
      { timeout: 20 * 60 * 1_000 },
    );

    if (typeof result.markdown_full === 'string' && result.markdown_full.trim()) {
      fullMarkdown = result.markdown_full;
    } else if (result.markdown?.pages?.length) {
      fullMarkdown = result.markdown.pages
        .sort((a, b) => a.page_number - b.page_number)
        .map((p) => ('markdown' in p ? p.markdown : ''))
        .join('\n\n');
    } else {
      throw new Error('LlamaParse returned an empty result (no markdown_full or pages)');
    }
  } finally {
    client.files.delete(uploadedFile.id).catch(() => {});
  }

  const textChunks = toChunks(fullMarkdown);
  if (!textChunks.length) throw new Error('toChunks produced 0 chunks');

  return { textChunks, outputDir: dirname(absolutePath) };
}
