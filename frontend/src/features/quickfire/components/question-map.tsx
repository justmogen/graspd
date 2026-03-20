/**
 * QuestionMap component - Navigation map showing all questions
 */

import { cn } from '@/lib/cn';

import type { QuestionMapProps } from '../types';

export function QuestionMap({
  questionStates,
  currentQuestion,
  onQuestionSelect,
}: QuestionMapProps) {
  return (
    <div className="glass-card p-4 md:p-6 flex flex-col gap-4 md:gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h3 className="font-semibold text-foreground flex items-center gap-2">
          <span className="material-symbols-outlined text-sm text-primary">map</span>
          Question Map
        </h3>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 md:gap-5 text-xs font-medium bg-sunken px-3 md:px-4 py-2 rounded-lg border border-border">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-primary rounded-sm" />
            <span className="text-muted">Attempted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-primary-muted border border-border rounded-sm" />
            <span className="text-muted">Unattempted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-warning bg-warning-muted rounded-sm" />
            <span className="text-muted">Flagged</span>
          </div>
        </div>
      </div>

      {/* Question grid - responsive columns */}
      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 md:gap-y-3 md:gap-x-3">
        {questionStates.map((state) => {
          const isCurrent = state.questionId === currentQuestion;
          const isAnswered = state.selectedAnswer !== null;
          const isFlagged = state.isFlagged;

          return (
            <button
              key={state.questionId}
              onClick={() => onQuestionSelect(state.questionId)}
              className={cn(
                'aspect-square rounded-sm font-bold text-xs flex items-center justify-center transition-all duration-200 max-h-10 max-w-10 sm:min-h-12 sm:min-w-12',
                isCurrent &&
                  'ring-2 ring-primary ring-offset-1 ring-offset-background scale-110 z-10',
                isFlagged &&
                  'border border-warning bg-warning-muted text-warning hover:bg-warning-muted/80',
                isAnswered && !isFlagged && 'bg-primary text-inverse hover:opacity-90',
                !isAnswered &&
                  !isFlagged &&
                  'bg-sunken border border-border text-muted hover:bg-raised hover:text-foreground',
              )}
            >
              {state.questionId}
            </button>
          );
        })}
      </div>
    </div>
  );
}
