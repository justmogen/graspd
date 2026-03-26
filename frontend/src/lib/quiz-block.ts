export type QuizType = 'multiple-choice' | 'true-false';

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizBlockPayload {
  type: QuizType;
  question: string;
  options: QuizOption[];
  correctOptionId: string | null;
  explanation: string | null;
}

type ParseSuccess = {
  ok: true;
  value: QuizBlockPayload;
};

type ParseFailure = {
  ok: false;
  error: string;
};

type ParseResult = ParseSuccess | ParseFailure;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeQuizType(value: unknown): QuizType | null {
  if (value === 'multiple-choice' || value === 'mcq') return 'multiple-choice';
  if (value === 'true-false' || value === 'true_false' || value === 'tf') return 'true-false';
  return null;
}

function normalizeOptions(value: unknown, type: QuizType): QuizOption[] | null {
  if (type === 'true-false') {
    return [
      { id: 'true', text: 'True' },
      { id: 'false', text: 'False' },
    ];
  }

  if (!Array.isArray(value) || value.length < 2 || value.length > 6) {
    return null;
  }

  const seen = new Set<string>();
  const normalized: QuizOption[] = [];

  for (const item of value) {
    if (!isRecord(item)) return null;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const text = typeof item.text === 'string' ? item.text.trim() : '';

    if (!id || !text || seen.has(id)) return null;
    seen.add(id);
    normalized.push({ id, text });
  }

  return normalized;
}

export function parseQuizBlockPayload(raw: string): ParseResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Invalid JSON.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Quiz payload must be a JSON object.' };
  }

  const type = normalizeQuizType(parsed.type);
  if (!type) {
    return { ok: false, error: 'Unsupported quiz type. Use multiple-choice or true-false.' };
  }

  const question = typeof parsed.question === 'string' ? parsed.question.trim() : '';
  if (!question || question.length > 500) {
    return { ok: false, error: 'Question is required and must be <= 500 characters.' };
  }

  const options = normalizeOptions(parsed.options, type);
  if (!options) {
    return { ok: false, error: 'Options must contain 2-6 unique { id, text } entries.' };
  }

  const correctOptionId =
    typeof parsed.correctId === 'string' && parsed.correctId.trim()
      ? parsed.correctId.trim()
      : typeof parsed.correctOptionId === 'string' && parsed.correctOptionId.trim()
        ? parsed.correctOptionId.trim()
        : null;

  if (correctOptionId && !options.some((option) => option.id === correctOptionId)) {
    return { ok: false, error: 'correctId must match one of the option ids.' };
  }

  const explanation =
    typeof parsed.explanation === 'string' && parsed.explanation.trim()
      ? parsed.explanation.trim().slice(0, 800)
      : null;

  return {
    ok: true,
    value: {
      type,
      question,
      options,
      correctOptionId,
      explanation,
    },
  };
}
