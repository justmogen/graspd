/**
 * Production-grade markdown + LaTeX renderer for AI chat responses.
 * Uses react-markdown with remark-math (parses $...$ and $$...$$)
 * and rehype-katex (renders LaTeX via KaTeX).
 */

import { isValidElement, type ComponentPropsWithoutRef, type ReactNode } from 'react';

import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import 'katex/contrib/mhchem';

import { cn } from '@/lib/cn';
import { parseQuizBlockPayload } from '@/lib/quiz-block';
import { MermaidBlock } from './mermaid-block';
import { QuizBlock } from './quiz-block';
import { QuizSheetBlock } from './quiz-sheet-block';
import { SacredTextBlock } from './sacred-text-block';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

interface ParsedPlainQuizQuestion {
  id: string;
  prompt: string;
  options: Array<{ label: 'A' | 'B' | 'C' | 'D'; text: string }>;
  correctOptionLabel?: 'A' | 'B' | 'C' | 'D';
}

const VERSE_TAG_PATTERN = /<(verse|scripture|sacred_text)([^>]*)>([\s\S]*?)<\/\1>/gi;
const PLAIN_QUESTION_BLOCK_PATTERN =
  /(?:^|\n)\s*Question\s*\d+\s*:\s*([\s\S]*?)(?=(?:\n\s*Question\s*\d+\s*:)|$)/gi;
const PLAIN_OPTION_MARKER_PATTERN = /\b([A-D])\)\s+/g;
const ANSWER_LINE_PATTERN = /(?:^|\n)\s*(?:Answers?|Correct\s+Answers?)\s*:\s*([^\n]+)/i;

function cleanOptionText(raw: string): { text: string; isMarkedCorrect: boolean } {
  const marked = /\(\s*correct\s*\)|\[\s*correct\s*\]|\*\s*correct\s*\*/i.test(raw);
  const text = raw
    .replace(/\(\s*correct\s*\)|\[\s*correct\s*\]|\*\s*correct\s*\*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  return { text, isMarkedCorrect: marked };
}

function parseAnswerKey(content: string): Record<number, 'A' | 'B' | 'C' | 'D'> {
  const result: Record<number, 'A' | 'B' | 'C' | 'D'> = {};
  const rawLine = content.match(ANSWER_LINE_PATTERN)?.[1];
  if (!rawLine) return result;

  const pairPattern = /(?:q(?:uestion)?\s*)?(\d+)\s*[-:=]\s*([A-D])/gi;
  for (const match of rawLine.matchAll(pairPattern)) {
    const index = Number(match[1]);
    const label = (match[2] ?? '').toUpperCase();
    if (!Number.isFinite(index) || index <= 0) continue;
    if (label === 'A' || label === 'B' || label === 'C' || label === 'D') {
      result[index] = label;
    }
  }

  return result;
}

function extractTraditionFromTagAttributes(attrs: string): string | null {
  const traditionMatch = attrs.match(/tradition\s*=\s*['"]([a-zA-Z_-]+)['"]/i);
  if (traditionMatch && traditionMatch[1]) {
    return traditionMatch[1].toLowerCase();
  }

  const sourceMatch = attrs.match(/source\s*=\s*['"]([a-zA-Z_-]+)['"]/i);
  if (sourceMatch && sourceMatch[1]) {
    return sourceMatch[1].toLowerCase();
  }

  return null;
}

function extractPlainQuizQuestion(
  blockText: string,
  index: number,
): ParsedPlainQuizQuestion | null {
  const markerMatches = Array.from(blockText.matchAll(PLAIN_OPTION_MARKER_PATTERN));
  if (markerMatches.length < 2) {
    return null;
  }

  const firstMarkerIndex = markerMatches[0]?.index;
  if (typeof firstMarkerIndex !== 'number') {
    return null;
  }

  const prompt = blockText.slice(0, firstMarkerIndex).replace(/\s+/g, ' ').trim();

  if (!prompt) {
    return null;
  }

  const options: ParsedPlainQuizQuestion['options'] = [];
  let markedCorrectOption: 'A' | 'B' | 'C' | 'D' | undefined;
  for (let i = 0; i < markerMatches.length; i += 1) {
    const current = markerMatches[i];
    if (!current || typeof current.index !== 'number') continue;

    const labelRaw = current[1];
    if (labelRaw !== 'A' && labelRaw !== 'B' && labelRaw !== 'C' && labelRaw !== 'D') continue;

    const start = current.index + current[0].length;
    const next = markerMatches[i + 1];
    const end = typeof next?.index === 'number' ? next.index : blockText.length;
    const textRaw = blockText.slice(start, end).trim();

    const cleaned = cleanOptionText(textRaw);
    const text = cleaned.text;

    if (!text) continue;
    if (cleaned.isMarkedCorrect) {
      markedCorrectOption = labelRaw;
    }
    options.push({ label: labelRaw, text });
  }

  if (options.length < 2) {
    return null;
  }

  return {
    id: `q-${index + 1}`,
    prompt,
    options,
    ...(markedCorrectOption ? { correctOptionLabel: markedCorrectOption } : {}),
  };
}

function normalizePlainQuizQuestions(content: string): string {
  const matches = Array.from(content.matchAll(PLAIN_QUESTION_BLOCK_PATTERN));
  if (matches.length === 0) {
    return content;
  }

  const dedupe = new Set<string>();
  const questions: ParsedPlainQuizQuestion[] = [];
  const answerKey = parseAnswerKey(content);

  for (let i = 0; i < matches.length; i += 1) {
    const rawBlock = String(matches[i]?.[1] ?? '').trim();
    if (!rawBlock) continue;

    const parsed = extractPlainQuizQuestion(rawBlock, i);
    if (!parsed) continue;

    const dedupeKey = `${parsed.prompt.toLowerCase()}::${parsed.options
      .map((option) => `${option.label}:${option.text.toLowerCase()}`)
      .join('|')}`;

    if (dedupe.has(dedupeKey)) {
      continue;
    }
    dedupe.add(dedupeKey);
    const questionNumber = questions.length + 1;
    const keyedLabel = answerKey[questionNumber];

    questions.push({
      ...parsed,
      ...(parsed.correctOptionLabel ? {} : keyedLabel ? { correctOptionLabel: keyedLabel } : {}),
    });
  }

  if (questions.length === 0) {
    return content;
  }

  const tailPromptMatch = content.match(/(?:^|\n)\s*What are your answers[^\n]*\??\s*$/i);
  const tailPrompt = tailPromptMatch?.[0]?.trim();

  const payload = {
    title: 'Practice Questions',
    questions,
    ...(tailPrompt ? { cta: tailPrompt } : {}),
  };

  return `\n\n\`\`\`quiz-sheet-json\n${JSON.stringify(payload)}\n\`\`\`\n\n`;
}

function normalizeSpecialTags(content: string): string {
  return content.replace(VERSE_TAG_PATTERN, (_, __tagName: string, attrs: string, body: string) => {
    const tradition = extractTraditionFromTagAttributes(attrs) ?? 'general';
    const textBody = String(body ?? '').trim();
    if (!textBody) return '';

    const fence = '```';
    return `\n\n${fence}sacred-text:${tradition}\n${textBody}\n${fence}\n\n`;
  });
}

function preprocessAiContent(content: string): string {
  return normalizePlainQuizQuestions(normalizeSpecialTags(content));
}

function extractCodeText(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }

  if (Array.isArray(children)) {
    return children
      .map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : ''))
      .join('');
  }

  return '';
}

const components = {
  h1: ({ children, ...props }: ComponentPropsWithoutRef<'h1'>) => (
    <h1 className="mb-4 mt-8 text-2xl font-bold tracking-tight text-foreground" {...props}>
      {children}
    </h1>
  ),
  h2: ({ children, ...props }: ComponentPropsWithoutRef<'h2'>) => (
    <h2 className="mb-3 mt-6 text-xl font-semibold tracking-tight text-foreground" {...props}>
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: ComponentPropsWithoutRef<'h3'>) => (
    <h3 className="mb-2 mt-5 text-lg font-medium tracking-tight text-foreground" {...props}>
      {children}
    </h3>
  ),
  p: ({ children, ...props }: ComponentPropsWithoutRef<'p'>) => (
    <p
      className="mb-4 wrap-break-word text-[15px] leading-[1.64] text-foreground/90 sm:text-[16px] sm:leading-[1.68]"
      {...props}
    >
      {children}
    </p>
  ),
  ol: ({ children, ...props }: ComponentPropsWithoutRef<'ol'>) => (
    <ol
      className="mb-4 list-decimal space-y-2 pl-6 text-[16px] leading-[1.75] marker:font-medium marker:text-foreground/70"
      {...props}
    >
      {children}
    </ol>
  ),
  ul: ({ children, ...props }: ComponentPropsWithoutRef<'ul'>) => (
    <ul
      className="mb-4 list-disc space-y-2 pl-6 text-[16px] leading-[1.75] marker:text-foreground/70"
      {...props}
    >
      {children}
    </ul>
  ),
  li: ({ children, ...props }: ComponentPropsWithoutRef<'li'>) => (
    <li className="leading-relaxed" {...props}>
      {children}
    </li>
  ),
  code: ({ children, className: codeClassName, ...props }: ComponentPropsWithoutRef<'code'>) => {
    const isBlock = typeof codeClassName === 'string' && codeClassName.startsWith('language-');
    const isQuizJsonBlock = isBlock && codeClassName === 'language-quiz-json';
    const isQuizSheetJsonBlock = isBlock && codeClassName === 'language-quiz-sheet-json';
    const isMermaidBlock = isBlock && codeClassName === 'language-mermaid';
    const sacredMatch =
      typeof codeClassName === 'string'
        ? codeClassName.match(/^language-sacred-text(?::([a-zA-Z_-]+))?$/)
        : null;
    const isSacredTextBlock = isBlock && Boolean(sacredMatch);

    if (isQuizJsonBlock) {
      const raw = extractCodeText(children).trim();
      const parsed = parseQuizBlockPayload(raw);

      if (parsed.ok) {
        return (
          <div data-custom-block="quiz">
            <QuizBlock payload={parsed.value} />
          </div>
        );
      }

      return (
        <div
          data-custom-block="quiz-fallback"
          className="my-3 rounded-xl border border-warning/35 bg-warning-muted p-3"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-warning">
            Invalid quiz-json block
          </p>
          <p className="mb-2 text-xs text-foreground/80">{parsed.error}</p>
          <code
            className={cn(
              'block overflow-x-auto rounded-lg bg-sunken p-3 font-mono text-xs text-foreground',
              codeClassName,
            )}
            {...props}
          >
            {children}
          </code>
        </div>
      );
    }

    if (isQuizSheetJsonBlock) {
      const raw = extractCodeText(children).trim();

      try {
        const payload = JSON.parse(raw) as {
          title?: string;
          questions?: Array<{
            id?: string;
            prompt?: string;
            correctOptionLabel?: string;
            correctOptionId?: string;
            options?: Array<{ label?: string; text?: string }>;
          }>;
          cta?: string;
        };

        const questions = Array.isArray(payload.questions)
          ? payload.questions
              .map((q, idx) => {
                const prompt = typeof q.prompt === 'string' ? q.prompt.trim() : '';
                const options = Array.isArray(q.options)
                  ? q.options
                      .map((opt) => {
                        const label = typeof opt.label === 'string' ? opt.label.trim() : '';
                        const text = typeof opt.text === 'string' ? opt.text.trim() : '';
                        if (
                          (label === 'A' || label === 'B' || label === 'C' || label === 'D') &&
                          text
                        ) {
                          return { label, text };
                        }
                        return null;
                      })
                      .filter((opt): opt is { label: 'A' | 'B' | 'C' | 'D'; text: string } =>
                        Boolean(opt),
                      )
                  : [];

                const normalizedCorrectLabel =
                  q.correctOptionLabel === 'A' ||
                  q.correctOptionLabel === 'B' ||
                  q.correctOptionLabel === 'C' ||
                  q.correctOptionLabel === 'D'
                    ? q.correctOptionLabel
                    : null;

                const correctOptionId =
                  typeof q.correctOptionId === 'string' ? q.correctOptionId.trim() : '';

                const derivedCorrectLabel =
                  normalizedCorrectLabel ??
                  (correctOptionId
                    ? (options.find((opt) => opt.label === correctOptionId)?.label ?? null)
                    : null);

                if (!prompt || options.length < 2) return null;
                return {
                  id: typeof q.id === 'string' && q.id.trim() ? q.id : `q-${idx + 1}`,
                  prompt,
                  options,
                  ...(derivedCorrectLabel ? { correctOptionLabel: derivedCorrectLabel } : {}),
                };
              })
              .filter(
                (
                  q,
                ): q is {
                  id: string;
                  prompt: string;
                  options: Array<{ label: 'A' | 'B' | 'C' | 'D'; text: string }>;
                  correctOptionLabel?: 'A' | 'B' | 'C' | 'D';
                } => Boolean(q),
              )
          : [];

        if (questions.length > 0) {
          return (
            <div data-custom-block="quiz-sheet">
              <QuizSheetBlock
                payload={{
                  title:
                    typeof payload.title === 'string' && payload.title.trim()
                      ? payload.title
                      : 'Practice Questions',
                  questions,
                  ...(typeof payload.cta === 'string' && payload.cta.trim()
                    ? { cta: payload.cta.trim() }
                    : {}),
                }}
              />
            </div>
          );
        }
      } catch {
        // fall through to generic code block
      }
    }

    if (isMermaidBlock) {
      const raw = extractCodeText(children).trim();
      return (
        <div data-custom-block="mermaid">
          <MermaidBlock chart={raw} />
        </div>
      );
    }

    if (isSacredTextBlock) {
      const raw = extractCodeText(children).trim();
      const tradition = sacredMatch?.[1] ?? 'general';
      return (
        <div data-custom-block="sacred-text">
          <SacredTextBlock content={raw} tradition={tradition} />
        </div>
      );
    }

    if (isBlock) {
      return (
        <code
          className={cn(
            'block overflow-x-auto rounded-lg bg-sunken p-4 font-mono text-sm text-foreground',
            codeClassName,
          )}
          {...props}
        >
          {children}
        </code>
      );
    }

    return (
      <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-xs text-primary" {...props}>
        {children}
      </code>
    );
  },
  pre: ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => {
    const child = children;

    if (isValidElement(child) && child.props && typeof child.props === 'object') {
      const customBlock = (child.props as Record<string, unknown>)['data-custom-block'];
      if (
        customBlock === 'quiz' ||
        customBlock === 'quiz-fallback' ||
        customBlock === 'quiz-sheet' ||
        customBlock === 'mermaid' ||
        customBlock === 'sacred-text'
      ) {
        return <>{child}</>;
      }
    }

    return (
      <pre
        className="mb-3 overflow-x-auto rounded-lg border border-border bg-sunken p-4"
        {...props}
      >
        {children}
      </pre>
    );
  },
  blockquote: ({ children, ...props }: ComponentPropsWithoutRef<'blockquote'>) => (
    <blockquote
      className="mb-3 border-l-4 border-primary/40 bg-primary/4 py-2 pl-4 pr-3 text-muted italic"
      {...props}
    >
      {children}
    </blockquote>
  ),
  strong: ({ children, ...props }: ComponentPropsWithoutRef<'strong'>) => (
    <strong className="font-semibold text-foreground" {...props}>
      {children}
    </strong>
  ),
  hr: (props: ComponentPropsWithoutRef<'hr'>) => <hr className="my-4 border-border" {...props} />,
  table: ({ children, ...props }: ComponentPropsWithoutRef<'table'>) => (
    <div className="mb-3 overflow-x-auto rounded-lg border border-border scrollbar-thin">
      <table className="min-w-136 text-sm sm:min-w-0 sm:w-full" {...props}>
        {children}
      </table>
    </div>
  ),
  th: ({ children, ...props }: ComponentPropsWithoutRef<'th'>) => (
    <th
      className="bg-sunken px-3 py-2 text-left text-xs font-semibold uppercase text-muted"
      {...props}
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }: ComponentPropsWithoutRef<'td'>) => (
    <td className="border-t border-border px-3 py-2 align-top" {...props}>
      {children}
    </td>
  ),
  img: ({ alt, ...props }: ComponentPropsWithoutRef<'img'>) => (
    <img
      alt={alt ?? ''}
      className="my-3 h-auto w-full rounded-lg border border-border object-contain"
      loading="lazy"
      {...props}
    />
  ),
};

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  const normalizedContent = preprocessAiContent(content);

  return (
    <div
      className={cn(
        'font-normal text-[16px] text-foreground/90',
        '[&_pre]:scrollbar-thin [&_pre]:max-w-full',
        '[&_.katex-display]:my-3 [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:pb-1 [&_.katex-display]:scrollbar-thin',
        '[&_.katex-display>.katex]:inline-block [&_.katex]:max-w-full',
        className,
      )}
    >
      <Markdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={components}
      >
        {normalizedContent}
      </Markdown>
    </div>
  );
}
