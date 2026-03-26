import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CircleAlert, CircleCheckBig, RotateCcw } from 'lucide-react';

import type { QuizBlockPayload } from '@/lib/quiz-block';
import { cn } from '@/lib/cn';

interface QuizBlockProps {
  payload: QuizBlockPayload;
}

function emitQuizEvent(eventName: string, payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(eventName, {
      detail: payload,
    }),
  );
}

export function QuizBlock({ payload }: QuizBlockProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const hasCorrectAnswer = Boolean(payload.correctOptionId);
  const isCorrect = hasCorrectAnswer && selectedOptionId === payload.correctOptionId;
  const canSubmit = Boolean(selectedOptionId) && !isSubmitted;

  const quizId = useMemo(
    () => `${payload.type}:${payload.question.toLowerCase().replace(/\s+/g, '-').slice(0, 48)}`,
    [payload.type, payload.question],
  );

  const submitLabel = hasCorrectAnswer ? 'Check Answer' : 'Submit Response';

  useEffect(() => {
    emitQuizEvent('graspd.quiz.viewed', {
      quizId,
      type: payload.type,
    });
  }, [quizId, payload.type]);

  const handleSubmit = () => {
    if (!canSubmit) return;

    setIsSubmitted(true);
    emitQuizEvent('graspd.quiz.attempted', {
      quizId,
      type: payload.type,
      selectedOptionId,
      hasCorrectAnswer,
      isCorrect,
    });
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setSelectedOptionId(null);
    emitQuizEvent('graspd.quiz.reset', {
      quizId,
      type: payload.type,
    });
  };

  return (
    <section
      className="my-4 rounded-2xl border border-primary/25 bg-primary/4 p-4 sm:p-5"
      aria-label="Quiz block"
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold tracking-wide text-inverse">
          Quiz
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {payload.type === 'true-false' ? 'True or False' : 'Multiple Choice'}
        </span>
      </div>

      <h3 className="mb-4 font-display text-[18px] font-bold leading-tight tracking-tight text-foreground sm:text-[19px]">
        {payload.question}
      </h3>

      <div className="space-y-2">
        {payload.options.map((option) => {
          const isSelected = selectedOptionId === option.id;
          const showCorrect =
            isSubmitted && hasCorrectAnswer && payload.correctOptionId === option.id;
          const showIncorrect =
            isSubmitted && hasCorrectAnswer && isSelected && payload.correctOptionId !== option.id;

          return (
            <button
              key={option.id}
              type="button"
              disabled={isSubmitted}
              aria-pressed={isSelected}
              onClick={() => setSelectedOptionId(option.id)}
              className={cn(
                'flex w-full items-start gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors',
                isSelected && !isSubmitted
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-surface hover:border-primary/35 hover:bg-raised',
                showCorrect && 'border-success bg-success/10',
                showIncorrect && 'border-error bg-error/10',
                isSubmitted && 'cursor-default',
              )}
            >
              <span className="mt-0.5 text-primary/80">
                {showCorrect ? (
                  <CircleCheckBig className="h-4 w-4" />
                ) : showIncorrect ? (
                  <CircleAlert className="h-4 w-4" />
                ) : (
                  <CheckCircle2
                    className={cn('h-4 w-4', isSelected ? 'text-primary' : 'text-faint')}
                  />
                )}
              </span>
              <span className="text-[14px] font-medium leading-relaxed text-foreground sm:text-[15px]">
                {option.text}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="rounded-full bg-primary px-4 py-2 text-xs font-semibold tracking-wide text-inverse transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitLabel}
        </button>

        {isSubmitted && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold tracking-wide text-foreground transition-colors hover:bg-raised"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </button>
        )}
      </div>

      {isSubmitted && (
        <div className="mt-4 rounded-xl border border-border bg-surface p-3">
          {hasCorrectAnswer ? (
            <p className={cn('text-sm leading-relaxed', isCorrect ? 'text-success' : 'text-error')}>
              {isCorrect
                ? 'Correct. Great work.'
                : 'Not quite yet. Review the explanation and retry.'}
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-muted">
              Response saved. Ask the tutor to review your reasoning.
            </p>
          )}

          {payload.explanation && (
            <p className="mt-2 text-sm leading-relaxed text-foreground/90">
              <span className="font-semibold text-foreground">Explanation: </span>
              {payload.explanation}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
