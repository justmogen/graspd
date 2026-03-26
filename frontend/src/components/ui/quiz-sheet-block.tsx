import { useMemo, useState } from 'react';
import { CheckCircle2, CircleAlert, CircleCheckBig, RotateCcw } from 'lucide-react';

import { cn } from '@/lib/cn';
import { useTutoringStore } from '@/features/tutoring/store/tutoring-store';

interface QuizSheetOption {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

interface QuizSheetQuestion {
  id: string;
  prompt: string;
  options: QuizSheetOption[];
  correctOptionLabel?: 'A' | 'B' | 'C' | 'D';
}

interface QuizSheetPayload {
  title: string;
  questions: QuizSheetQuestion[];
  cta?: string;
}

interface QuizSheetBlockProps {
  payload: QuizSheetPayload;
}

export function QuizSheetBlock({ payload }: QuizSheetBlockProps) {
  const [submitted, setSubmitted] = useState(false);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [hasQueuedTutorGuidance, setHasQueuedTutorGuidance] = useState(false);
  const [expandedRationale, setExpandedRationale] = useState<Record<string, boolean>>({});
  const sendMessage = useTutoringStore((s) => s.sendMessage);
  const isStreaming = useTutoringStore((s) => s.isStreaming);

  const answeredCount = useMemo(
    () => payload.questions.filter((q) => Boolean(selections[q.id])).length,
    [payload.questions, selections],
  );

  const total = payload.questions.length;
  const canSubmit = !submitted && total > 0 && answeredCount === total;

  const score = useMemo(() => {
    if (!submitted) return null;

    const keyed = payload.questions.filter((q) => Boolean(q.correctOptionLabel));
    if (keyed.length === 0) return null;

    const correct = keyed.filter((q) => selections[q.id] === q.correctOptionLabel).length;
    return {
      correct,
      total: keyed.length,
      percentage: Math.round((correct / keyed.length) * 100),
    };
  }, [payload.questions, selections, submitted]);

  const hasAnswerKey = useMemo(
    () => payload.questions.some((q) => Boolean(q.correctOptionLabel)),
    [payload.questions],
  );

  const buildConceptLabel = (prompt: string): string => {
    const normalized = prompt
      .replace(/question\s*\d+\s*:/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    const firstClause = normalized.split(/[?.!]/)[0] ?? normalized;
    return firstClause.slice(0, 80).trim();
  };

  const buildInlineFeedback = (question: QuizSheetQuestion): string => {
    const selectedLabel = selections[question.id];
    const selectedOption = question.options.find((opt) => opt.label === selectedLabel);
    const concept = buildConceptLabel(question.prompt);

    if (!question.correctOptionLabel) {
      return selectedOption
        ? `Reflection: You chose ${selectedOption.label}) ${selectedOption.text}. Review the concept of ${concept} and explain why this option might be valid.`
        : `Reflection: Revisit the concept of ${concept} and justify your final choice.`;
    }

    const isCorrect = selectedLabel === question.correctOptionLabel;
    const correctOption = question.options.find((opt) => opt.label === question.correctOptionLabel);

    if (isCorrect) {
      return correctOption
        ? `Correct. You identified ${correctOption.label}) ${correctOption.text}. Key concept: ${concept}.`
        : `Correct. Key concept: ${concept}.`;
    }

    return correctOption
      ? `Incorrect. You selected ${selectedLabel ?? '-'} while the best answer is ${correctOption.label}) ${correctOption.text}. Focus concept: ${concept}.`
      : `Incorrect. Revisit concept: ${concept}.`;
  };

  const buildRichRationale = (
    question: QuizSheetQuestion,
  ): { concept: string; reason: string; nextStep: string } => {
    const concept = buildConceptLabel(question.prompt);
    const selectedLabel = selections[question.id];
    const selectedOption = question.options.find((opt) => opt.label === selectedLabel);
    const correctLabel = question.correctOptionLabel;
    const correctOption = question.options.find((opt) => opt.label === correctLabel);

    if (!correctLabel || !correctOption) {
      return {
        concept,
        reason: selectedOption
          ? `You selected ${selectedOption.label}) ${selectedOption.text}. This quiz set has no fixed key, so justification should come from concept reasoning and evidence from the lesson.`
          : 'No option was selected yet. This quiz set has no fixed key, so evaluate answers by concept reasoning from the lesson.',
        nextStep: `Explain the concept of ${concept} in one sentence, then justify your final answer using that concept.`,
      };
    }

    const isCorrect = selectedLabel === correctLabel;
    if (isCorrect) {
      return {
        concept,
        reason: `Your choice matches the key answer (${correctOption.label}). The option best aligns with the core concept tested in this question.`,
        nextStep: `Strengthen mastery by solving a variation of this concept: ${concept}.`,
      };
    }

    return {
      concept,
      reason: `Your choice ${selectedLabel ?? '-'} does not align with the key concept. The better match is ${correctOption.label}) ${correctOption.text}.`,
      nextStep: `Revise ${concept} and compare why ${correctLabel} fits better than ${selectedLabel ?? 'your choice'}.`,
    };
  };

  const buildTutorGuidancePrompt = (): string => {
    const reviewLines = payload.questions.map((question, index) => {
      const selectedLabel = selections[question.id] ?? 'No selection';
      const selectedOption = question.options.find((opt) => opt.label === selectedLabel);
      const selectedText = selectedOption
        ? `${selectedOption.label}) ${selectedOption.text}`
        : selectedLabel;
      const correctText = question.correctOptionLabel
        ? question.options.find((opt) => opt.label === question.correctOptionLabel)?.text
        : null;
      const correctLine = question.correctOptionLabel
        ? ` | correct: ${question.correctOptionLabel}) ${correctText ?? ''}`
        : '';

      return `${index + 1}. ${question.prompt} | chosen: ${selectedText}${correctLine}`;
    });

    const scoreLine = score
      ? `Score: ${score.correct}/${score.total} (${score.percentage}%).`
      : 'No fixed answer key in this quiz.';

    return [
      'Please mark my submitted quiz and teach me from it.',
      scoreLine,
      'Provide concise feedback with:',
      '1) why each chosen answer is correct or incorrect,',
      '2) concept(s) I should revise for each question,',
      '3) one short follow-up question for my weakest area.',
      'Quiz responses:',
      ...reviewLines,
    ].join('\n');
  };

  return (
    <section
      className="my-4 rounded-2xl border border-primary/30 bg-primary/4 p-3.5 sm:p-5"
      aria-label="Quiz sheet"
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-inverse">
            Quiz Set
          </span>
          <h3
            className="mt-2 wrap-break-word font-display text-[18px] font-bold tracking-tight text-foreground sm:text-xl"
            style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
          >
            {payload.title}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {answeredCount}/{total} answered
          </p>
        </div>
      </header>

      <div className="space-y-4">
        {payload.questions.map((question, index) => {
          const selected = selections[question.id] ?? null;
          return (
            <article
              key={question.id}
              className="overflow-hidden rounded-xl border border-border/80 bg-surface p-3 sm:p-4"
            >
              <h4
                className="mb-3 wrap-break-word font-display text-[15px] font-bold leading-snug tracking-tight text-foreground sm:text-[17px]"
                style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
              >
                Question {index + 1}: {question.prompt}
              </h4>

              <div className="grid gap-2">
                {question.options.map((option) => {
                  const active = selected === option.label;
                  const isCorrectOption = question.correctOptionLabel === option.label;
                  const showCorrectOption =
                    submitted && Boolean(question.correctOptionLabel) && isCorrectOption;
                  const showIncorrectSelection =
                    submitted && Boolean(question.correctOptionLabel) && active && !isCorrectOption;

                  return (
                    <button
                      key={`${question.id}-${option.label}`}
                      type="button"
                      disabled={submitted}
                      onClick={() => {
                        if (submitted) return;
                        setSelections((prev) => ({ ...prev, [question.id]: option.label }));
                      }}
                      className={cn(
                        'flex w-full min-w-0 items-start gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors',
                        active && !submitted
                          ? 'border-primary/60 bg-primary/10'
                          : 'border-border bg-background hover:border-primary/35 hover:bg-raised',
                        showCorrectOption && 'border-success/45 bg-success/10',
                        showIncorrectSelection && 'border-error/45 bg-error/10',
                        submitted && 'cursor-default',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold',
                          active && !submitted
                            ? 'border-primary bg-primary text-inverse'
                            : showCorrectOption
                              ? 'border-success bg-success text-inverse'
                              : showIncorrectSelection
                                ? 'border-error bg-error text-inverse'
                                : 'border-border text-muted',
                        )}
                      >
                        {option.label}
                      </span>
                      <span
                        className="min-w-0 flex-1 wrap-break-word text-sm leading-relaxed text-foreground"
                        style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                      >
                        {option.text}
                      </span>

                      {showCorrectOption && (
                        <CircleCheckBig className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-success" />
                      )}
                      {showIncorrectSelection && (
                        <CircleAlert className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-error" />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && question.correctOptionLabel && (
                <p
                  className={cn(
                    'mt-2 text-xs font-medium',
                    selections[question.id] === question.correctOptionLabel
                      ? 'text-success'
                      : 'text-error',
                  )}
                >
                  {selections[question.id] === question.correctOptionLabel
                    ? 'AI Marking: Correct. Well done.'
                    : `AI Marking: Incorrect. Correct answer is ${question.correctOptionLabel}.`}
                </p>
              )}

              {submitted && (
                <>
                  <p
                    className="mt-1.5 text-xs text-foreground/80"
                    style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    {buildInlineFeedback(question)}
                  </p>

                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedRationale((prev) => ({
                          ...prev,
                          [question.id]: !prev[question.id],
                        }));
                      }}
                      className="inline-flex items-center rounded-full border border-border/80 bg-background px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-foreground transition-colors hover:bg-raised"
                    >
                      {expandedRationale[question.id] ? 'Hide Why' : 'Show Why'}
                    </button>

                    {expandedRationale[question.id] &&
                      (() => {
                        const rationale = buildRichRationale(question);
                        return (
                          <div className="mt-2 rounded-lg border border-border/70 bg-background p-2.5 text-xs">
                            <p
                              className="text-foreground/85"
                              style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                            >
                              <span className="font-semibold text-foreground">Concept:</span>{' '}
                              {rationale.concept}
                            </p>
                            <p
                              className="mt-1 text-foreground/85"
                              style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                            >
                              <span className="font-semibold text-foreground">Why:</span>{' '}
                              {rationale.reason}
                            </p>
                            <p
                              className="mt-1 text-foreground/85"
                              style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                            >
                              <span className="font-semibold text-foreground">Next:</span>{' '}
                              {rationale.nextStep}
                            </p>
                          </div>
                        );
                      })()}
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>

      <footer className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => {
            setSubmitted(true);

            if (!hasQueuedTutorGuidance && !isStreaming) {
              setHasQueuedTutorGuidance(true);
              const prompt = buildTutorGuidancePrompt();
              void sendMessage(prompt);
            }
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold uppercase tracking-wide text-inverse transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Submit All Answers
        </button>

        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setSelections({});
            setHasQueuedTutorGuidance(false);
            setExpandedRationale({});
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold uppercase tracking-wide text-foreground transition-colors hover:bg-raised sm:w-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>

        {payload.cta && (
          <p className="w-full text-xs font-medium text-muted sm:ml-auto sm:w-auto">
            {payload.cta}
          </p>
        )}
      </footer>

      {submitted && (
        <div className="mt-3 rounded-xl border border-success/35 bg-success/10 p-3 text-sm text-success">
          {score
            ? `AI Marking Complete. Score: ${score.correct}/${score.total} (${score.percentage}%).`
            : hasAnswerKey
              ? 'AI Marking Complete.'
              : 'Submitted. No answer key in this quiz yet, so the tutor cannot auto-mark this set.'}
        </div>
      )}

      {submitted && (
        <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-surface">
          <div className="min-w-136 sm:min-w-0">
            <div className="grid grid-cols-[72px_1fr_1fr_84px] border-b border-border bg-sunken/80 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <span>Q#</span>
              <span>Your Answer</span>
              <span>Correct</span>
              <span>Status</span>
            </div>

            {payload.questions.map((question, index) => {
              const selectedLabel = selections[question.id];
              const selectedOption = question.options.find((opt) => opt.label === selectedLabel);
              const selectedText = selectedOption
                ? `${selectedOption.label}) ${selectedOption.text}`
                : 'No selection';

              const correctLabel = question.correctOptionLabel;
              const correctOption = question.options.find((opt) => opt.label === correctLabel);
              const correctText = correctOption
                ? `${correctOption.label}) ${correctOption.text}`
                : 'N/A';

              const isCorrect = Boolean(correctLabel) && selectedLabel === correctLabel;

              return (
                <div
                  key={`summary-${question.id}`}
                  className="grid grid-cols-[72px_1fr_1fr_84px] items-start gap-2 border-b border-border/60 px-3 py-2.5 text-xs last:border-b-0"
                >
                  <span className="font-semibold text-foreground/85">Question {index + 1}</span>
                  <span
                    className="text-foreground/85"
                    style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    {selectedText}
                  </span>
                  <span
                    className="text-foreground/80"
                    style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    {correctText}
                  </span>
                  <span
                    className={cn(
                      'inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                      correctLabel
                        ? isCorrect
                          ? 'bg-success/15 text-success'
                          : 'bg-error/15 text-error'
                        : 'bg-info/15 text-info',
                    )}
                  >
                    {correctLabel ? (isCorrect ? 'Correct' : 'Review') : 'Pending'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
