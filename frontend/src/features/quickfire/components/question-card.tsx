/**
 * QuestionCard component - Displays question with NotebookLM-style answer options
 */

import { cn } from '@/lib/cn';

import type { QuestionCardProps } from '../types';

export function QuestionCard({
  question,
  selectedAnswer,
  onAnswerSelect,
  currentQuestionId,
  onPrevious,
  onNext,
  canGoPrevious,
  canGoNext,
  totalQuestions,
}: QuestionCardProps) {
  return (
    <div className="glass-card p-4 md:p-8 flex flex-col relative overflow-hidden min-h-96 md:min-h-135 h-full">
      {/* Decorative gradient */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-br from-primary/5 to-accent-blue/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 md:mb-8 pb-4 border-b border-border relative z-10">
        <span className="text-primary font-bold bg-primary-muted px-3 md:px-4 py-1.5 rounded-pill text-sm flex items-center gap-2 border border-primary/20 self-start">
          <span className="material-symbols-outlined text-sm">quiz</span>
          Question {currentQuestionId}
        </span>

        <div className="flex items-center gap-2 md:gap-4">
          {/* Timer */}
          <div className="flex items-center gap-2 text-muted bg-sunken px-2 md:px-3 py-1.5 rounded-pill border border-border">
            <span className="material-symbols-outlined text-[18px]">timer</span>
            <span className="font-mono text-sm font-semibold">03:45</span>
          </div>

          {/* Marks */}
          <span className="text-primary font-bold text-sm bg-primary-muted px-3 md:px-4 py-1.5 rounded-pill border border-primary/20">
            {question.marks} Marks
          </span>
        </div>
      </div>

      {/* Question text */}
      <div className="text-base md:text-lg text-foreground leading-relaxed mb-6 md:mb-10 font-medium relative z-10">
        {question.text}
      </div>

      {/* Answer options - NotebookLM style */}
      <div className="flex flex-col gap-2 md:gap-3 relative z-10">
        {question.options.map((option) => {
          const isSelected = selectedAnswer === option.id;

          return (
            <button
              key={option.id}
              onClick={() => onAnswerSelect(option.id)}
              className={cn(
                'group relative rounded-lg p-3 md:p-4 flex items-center gap-3 md:gap-4 text-left transition-all duration-200',
                'border hover:shadow-sm',
                isSelected
                  ? 'border-primary bg-primary/5 shadow-glow'
                  : 'border-border bg-surface/30 hover:border-border-hover hover:bg-surface/50',
              )}
            >
              {/* Radio button style indicator */}
              <div
                className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-200 shrink-0',
                  isSelected
                    ? 'border-primary bg-primary'
                    : 'border-border group-hover:border-border-hover',
                )}
              >
                {isSelected && <div className="w-2 h-2 rounded-full bg-inverse animate-scale-in" />}
              </div>

              {/* Option letter badge */}
              <div
                className={cn(
                  'w-8 h-8 rounded-md flex items-center justify-center font-bold text-sm transition-all duration-200 shrink-0',
                  isSelected
                    ? 'bg-primary text-inverse'
                    : 'bg-sunken text-muted group-hover:bg-raised group-hover:text-foreground',
                )}
              >
                {option.id}
              </div>

              {/* Option text */}
              <span
                className={cn(
                  'flex-1 font-medium text-sm md:text-base transition-colors duration-200',
                  isSelected ? 'text-foreground' : 'text-foreground group-hover:text-foreground',
                )}
              >
                {option.text}
              </span>
            </button>
          );
        })}
      </div>

      {/* Navigation buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-auto pt-4 md:pt-6 relative z-10">
        <button
          onClick={onPrevious}
          disabled={!canGoPrevious}
          className={cn(
            'flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all w-full sm:w-auto sm:order-1',
            canGoPrevious
              ? 'hover:bg-raised text-foreground bg-primary-muted border-primary'
              : 'opacity-50 cursor-not-allowed text-muted bg-primary-muted border-primary',
          )}
        >
          Previous
        </button>

        <div className="flex flex-col items-center gap-1 sm:order-2">
          <span className="text-[10px] text-muted uppercase tracking-wide font-bold">Question</span>
          <span className="text-foreground font-bold font-mono">
            {currentQuestionId} of {totalQuestions}
          </span>
        </div>

        <button
          onClick={onNext}
          disabled={!canGoNext}
          className={cn(
            'flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all w-full sm:w-auto sm:order-3',
            canGoNext
              ? 'hover:bg-raised text-foreground bg-primary-muted border-primary'
              : 'opacity-50 cursor-not-allowed text-muted bg-primary-muted border-primary',
          )}
        >
          Next
        </button>
      </div>
    </div>
  );
}
