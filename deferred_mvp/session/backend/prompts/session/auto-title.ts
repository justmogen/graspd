const TITLE_MAX_CHARS = 50;
const MESSAGE_EXCERPT_MAX_CHARS = 200;

const GENERIC_TITLE_PATTERNS = [
  /^new\s+session$/i,
  /^new\s+conversation$/i,
  /^tutoring\s+session$/i,
  /^conversation$/i,
  /^study\s+session$/i,
];

const STOPWORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'how',
  'i',
  'in',
  'into',
  'is',
  'it',
  'of',
  'on',
  'or',
  'the',
  'to',
  'we',
  'what',
  'with',
  'you',
]);

export function buildAutoTitlePrompt(input: {
  topicName?: string;
  userMessage: string;
  assistantMessage: string;
}): string {
  const userExcerpt = input.userMessage.slice(0, MESSAGE_EXCERPT_MAX_CHARS);
  const assistantExcerpt = input.assistantMessage.slice(0, MESSAGE_EXCERPT_MAX_CHARS);
  const topicContext =
    input.topicName && input.topicName.trim().length > 0
      ? ` for this tutoring conversation about "${input.topicName}"`
      : ' for this tutoring conversation';

  return `Generate a very short, descriptive title (max ${TITLE_MAX_CHARS} characters)${topicContext}.

Student question: "${userExcerpt}"
Tutor response: "${assistantExcerpt}"

Return ONLY the title, nothing else. Make it specific to what the student is learning about, not generic.
Do not return generic titles like "Tutoring Session", "Conversation", or only the raw topic phrase.
Examples: "Photosynthesis Process", "Solving Quadratic Equations", "Kenyan Independence Timeline"`;
}

export function normalizeAutoTitle(rawTitle: string): string {
  return rawTitle
    .trim()
    .replace(/^["']|["']$/g, '')
    .slice(0, TITLE_MAX_CHARS);
}

export function isWeakAutoTitle(title: string, topicName?: string): boolean {
  const normalized = title.trim();
  if (!normalized) return true;
  if (GENERIC_TITLE_PATTERNS.some((pattern) => pattern.test(normalized))) return true;

  const compact = normalized
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (topicName) {
    const topicCompact = topicName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    if (compact === topicCompact) return true;
  }

  const tokens = compact.split(/\s+/).filter(Boolean);
  if (tokens.length < 2) return true;

  return false;
}

function toTitleCase(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1).toLowerCase())
    .join(' ');
}

export function deriveTitleFromUserMessage(userMessage: string): string {
  const cleaned = userMessage
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOPWORDS.has(token));

  const unique = Array.from(new Set(cleaned)).slice(0, 4);
  if (unique.length === 0) {
    return '';
  }

  const candidate = toTitleCase(unique.join(' '));
  return candidate.slice(0, TITLE_MAX_CHARS);
}
