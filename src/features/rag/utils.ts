/**
 * utils.ts — Shared helpers used across the RAG pipeline.
 *
 * Centralises sleep, error extraction, and subject labels
 * to avoid duplication across pdfChunker, embedder, ingestDocument, etc.
 */

/** Promise-based delay. */
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Rough token estimate (1 token ≈ 4 chars). */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

/**
 * Walk the `.cause` chain to build a full diagnostic error message.
 * Node's native fetch buries real errors (DNS, TLS) 2-3 levels deep.
 */
export function extractErrorChain(err: unknown, maxDepth = 6): string {
  const msgs: string[] = [];
  let current: unknown = err;
  let depth = 0;

  while (current && depth < maxDepth) {
    if (current instanceof Error) {
      if (current.message) msgs.push(current.message);
      current = current.cause;
    } else {
      const s = String(current);
      if (s) msgs.push(s);
      break;
    }
    depth++;
  }

  return msgs.filter(Boolean).join(' → ') || 'Unknown error';
}

/**
 * Returns only the ROOT cause message (deepest level of the `.cause` chain).
 * Useful when the top-level error message is a long SQL query string that
 * would consume the entire `errorMessage` storage budget, hiding the real cause.
 */
export function extractRootCause(err: unknown, maxDepth = 6): string {
  let current: unknown = err;
  let last = 'Unknown error';
  let depth = 0;

  while (current && depth < maxDepth) {
    if (current instanceof Error) {
      if (current.message) last = current.message;
      current = (current as Error & { cause?: unknown }).cause;
    } else {
      const s = String(current);
      if (s) last = s;
      break;
    }
    depth++;
  }

  return last;
}

/**
 * Extract ALL diagnostic fields from an error, including pg `DatabaseError`
 * fields (code, detail, hint, column, constraint) that sit as direct properties
 * rather than in `.message` or `.cause`.
 * Outputs DEEPEST cause first so the real PG error is visible at the start
 * (important when the string is truncated for DB storage).
 */
export function extractPgErrorDetails(err: unknown): string {
  // Collect all errors in the chain, deepest last
  const chain: (Error | Record<string, unknown>)[] = [];
  let cur: unknown = err;
  let depth = 0;
  while (cur && depth++ < 8) {
    if (cur instanceof Error) {
      chain.push(cur);
      cur = (cur as Error & { cause?: unknown }).cause;
    } else if (typeof cur === 'object') {
      chain.push(cur as Record<string, unknown>);
      break;
    } else {
      break;
    }
  }

  // Build output deepest-first so the real PG error appears at the top
  const lines: string[] = [];
  for (const e of chain.reverse()) {
    const as = e as Record<string, unknown>;
    const name   = (e instanceof Error ? e.constructor.name : 'Object');
    const msg    = String(as['message'] ?? '').slice(0, 300);
    lines.push(`[${name}] ${msg}`);
    for (const key of ['code', 'severity', 'detail', 'hint', 'column', 'constraint', 'table', 'schema', 'routine', 'position']) {
      if (as[key] != null) lines.push(`  ${key}: ${as[key]}`);
    }
  }
  return lines.join('\n') || String(err);
}

/** Human-readable subject display names. */
export const SUBJECT_LABELS: Record<string, string> = {
  mathematics: 'Mathematics',
  integrated_science: 'Integrated Science',
  social_studies: 'Social Studies',
  agriculture_and_nutrition: 'Agriculture & Nutrition',
  creative_arts_and_sports: 'Creative Arts & Sports',
  pre_technical_studies: 'Pre-Technical Studies',
  cre: 'CRE', ire: 'IRE', hre: 'HRE',
  english: 'English', kiswahili: 'Kiswahili', general: 'General',
};
