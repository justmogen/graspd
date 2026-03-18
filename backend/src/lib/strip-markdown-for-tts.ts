/**
 * Sanitize AI markdown output for text-to-speech.
 *
 * TTS engines speak raw text literally — "asterisk asterisk bold asterisk asterisk"
 * or garble on LaTeX. This converts AI markdown responses to clean, speakable prose.
 *
 * Used by:
 *   - backend/features/voice/tts.service.ts (server-side safety net)
 *   - frontend/lib/strip-markdown-for-tts.ts (client-side, before calling /api/voice/tts)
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
      // ── Horizontal rules — replace with a pause period ────────────────────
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
 * Split a long cleaned string into sentence-boundary chunks for sequential TTS.
 *
 * Groq PlayAI TTS limit: 10,000 chars per request.
 * Chunking at sentence boundaries means each audio clip ends naturally,
 * enabling playback of the first chunk while the next is being synthesized.
 */
export function chunkForTts(text: string, maxChars = 4000): string[] {
  if (text.length <= maxChars) return [text];

  const chunks: string[] = [];
  // Split on sentence-ending punctuation (. ! ?) followed by whitespace or end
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
