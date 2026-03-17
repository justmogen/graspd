/**
 * Sanitize AI markdown output for text-to-speech.
 *
 * Mirror of backend/src/lib/strip-markdown-for-tts.ts — kept identical so
 * the client can pre-strip before sending to /api/voice/tts, and the server
 * strips again as a safety net.
 */

/**
 * Convert a markdown-formatted AI response into plain speakable text.
 */
export function stripMarkdownForTts(text: string): string {
  return (
    text
      // ── Fenced code blocks — remove entirely (not speakable) ───────────────
      .replace(/```[\s\S]*?```/g, '')
      // ── Inline code — remove entirely ──────────────────────────────────────
      .replace(/`[^`\n]+`/g, '')
      // ── LaTeX display math: $$...$$ and \[...\] ────────────────────────────
      .replace(/\$\$[\s\S]*?\$\$/g, '')
      .replace(/\\\[[\s\S]*?\\\]/g, '')
      // ── LaTeX inline math: $...$ and \(...\) ───────────────────────────────
      .replace(/\\\([\s\S]*?\\\)/g, '')
      .replace(/\$[^$\n]+\$/g, '')
      // ── LaTeX commands: \frac{}{}, \sqrt{}, etc ────────────────────────────
      .replace(/\\[a-zA-Z]+(?:\{[^}]*\})+/g, '')
      .replace(/\\[a-zA-Z]+/g, '')
      // ── Headings — keep text, drop # symbols ───────────────────────────────
      .replace(/^#{1,6}\s+(.+)$/gm, '$1')
      // ── Bold + italic combined ***text*** ──────────────────────────────────
      .replace(/\*{3}(.+?)\*{3}/g, '$1')
      // ── Bold **text** ──────────────────────────────────────────────────────
      .replace(/\*{2}(.+?)\*{2}/g, '$1')
      // ── Italic *text* ──────────────────────────────────────────────────────
      .replace(/\*(.+?)\*/g, '$1')
      // ── Bold/italic underscores ────────────────────────────────────────────
      .replace(/_{3}(.+?)_{3}/g, '$1')
      .replace(/_{2}(.+?)_{2}/g, '$1')
      .replace(/_(.+?)_/g, '$1')
      // ── Strikethrough ──────────────────────────────────────────────────────
      .replace(/~~(.+?)~~/g, '$1')
      // ── Blockquotes — keep content ─────────────────────────────────────────
      .replace(/^>\s*/gm, '')
      // ── Horizontal rules ───────────────────────────────────────────────────
      .replace(/^[-*_]{3,}\s*$/gm, '.')
      // ── Unordered list bullets ─────────────────────────────────────────────
      .replace(/^[ \t]*[-*+]\s+/gm, '')
      // ── Ordered list numbers ───────────────────────────────────────────────
      .replace(/^[ \t]*\d+\.\s+/gm, '')
      // ── Links — keep display text, drop URL ────────────────────────────────
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // ── Images — drop entirely ─────────────────────────────────────────────
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      // ── HTML tags ──────────────────────────────────────────────────────────
      .replace(/<[^>]+>/g, '')
      // ── Collapse 3+ blank lines into one ───────────────────────────────────
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

/**
 * Split cleaned text into sentence-boundary chunks for sequential TTS requests.
 * Smaller chunks = faster time-to-first-audio (first chunk plays while next synthesises).
 */
export function chunkForTts(text: string, maxChars = 4000): string[] {
  if (text.length <= maxChars) return [text];

  const chunks: string[] = [];
  const sentences = text.match(/[^.!?]*[.!?]+\s*/g) ?? [text];

  let current = '';
  for (const sentence of sentences) {
    if (current.length + sentence.length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current += sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  return chunks;
}
