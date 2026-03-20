import { useState } from 'react';

import { NavBar } from '@/components/shared/nav-bar';

import { QuestionCard } from './components/question-card';
import { QuestionMap } from './components/question-map';
import { HintPanel } from './components/hint-panel';
import { Footer } from './components/footer';
import { useHintStore } from './store/use-hint-store';
import type { Question, QuestionState, ProgressData } from './types';

/* ─── Mock Data ────────────────────────────────────────────────── */

const mockQuestion: Question = {
  id: 12,
  text: 'A water tank has two pipes, A and B. Pipe A can fill the tank in 4 hours, and Pipe B can empty it in 6 hours. If both pipes are opened simultaneously when the tank is empty, how long will it take to fill the tank to 75% of its capacity?',
  marks: 5,
  options: [
    { id: 'A', text: '6 hours' },
    { id: 'B', text: '9 hours' },
    { id: 'C', text: '12 hours' },
    { id: 'D', text: '18 hours' },
  ],
  hints: [
    {
      title: 'Hint 1 of 3: Understand Rates',
      content:
        'First, determine the rate at which each pipe works per hour.\n\nPipe A rate: 1/4 of tank per hour\nPipe B rate: -1/6 of tank per hour (emptying)\n\nWhat is their combined rate when working together?',
      isLocked: false,
    },
    {
      title: 'Hint 2 of 3: Combined Rate',
      content: 'Calculate the combined rate by adding the individual rates...',
      isLocked: true,
    },
    {
      title: 'Hint 3 of 3: Target Capacity',
      content: 'Now calculate the time needed to reach 75% capacity...',
      isLocked: true,
    },
  ],
};

const totalQuestions = 20;

const mockProgress: ProgressData = {
  completed: 12,
  total: 20,
  score: 85,
  timeRemaining: '42m',
};

/* ─── Component ─────────────────────────────────────────────────── */

export default function QuickfirePage() {
  const [currentQuestionId, setCurrentQuestionId] = useState<number>(12);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showMobileHints, setShowMobileHints] = useState<boolean>(false);
  const resetHints = useHintStore((state) => state.resetHints);

  const [questionStates] = useState<QuestionState[]>(
    Array.from({ length: totalQuestions }, (_, i) => ({
      questionId: i + 1,
      selectedAnswer: i < 11 ? 'A' : null,
      isFlagged: i === 2 || i === 7,
      timeSpent: 0,
    })),
  );

  const handleAnswerSelect = (optionId: string) => {
    setSelectedAnswer(optionId);
  };

  const closeMobileHints = () => {
    setShowMobileHints(false);
  };

  const openMobileHints = () => {
    setShowMobileHints(true);
  };

  const goToNextQuestion = () => {
    if (currentQuestionId < totalQuestions) {
      setCurrentQuestionId((prev) => prev + 1);
      setSelectedAnswer(null);
      resetHints();
      closeMobileHints();
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionId > 1) {
      setCurrentQuestionId((prev) => prev - 1);
      setSelectedAnswer(null);
      resetHints();
      closeMobileHints();
    }
  };

  const goToQuestion = (questionId: number) => {
    setCurrentQuestionId(questionId);
    setSelectedAnswer(null);
    resetHints();
    closeMobileHints();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <NavBar title="Quickfire Challenge" />

      <div className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-[10%] -left-[10%] h-[40%] w-[40%] rounded-full opacity-30 blur-[120px]"
            style={{
              background: 'radial-gradient(circle, var(--color-primary) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute -bottom-[10%] -right-[10%] h-[50%] w-[50%] rounded-full opacity-20 blur-[120px]"
            style={{
              background: 'radial-gradient(circle, var(--color-accent-blue) 0%, transparent 70%)',
            }}
          />
        </div>

        <main className="relative z-10 flex flex-1 flex-col gap-4 p-3 md:gap-6 md:p-6 lg:flex-row">
          <section className="flex flex-col gap-4 md:gap-6 lg:w-[60%]">
            <div className="flex-1 overflow-y-auto scrollbar-thin pr-2">
              <QuestionCard
                question={mockQuestion}
                selectedAnswer={selectedAnswer}
                onAnswerSelect={handleAnswerSelect}
                currentQuestionId={currentQuestionId}
                onPrevious={goToPreviousQuestion}
                onNext={goToNextQuestion}
                canGoPrevious={currentQuestionId > 1}
                canGoNext={currentQuestionId < totalQuestions}
                totalQuestions={totalQuestions}
              />
            </div>

            <div className="shrink-0">
              <QuestionMap
                questionStates={questionStates}
                currentQuestion={currentQuestionId}
                onQuestionSelect={goToQuestion}
              />
            </div>
          </section>

          <aside className="hidden flex-col overflow-hidden lg:flex lg:w-[40%]">
            <HintPanel hints={mockQuestion.hints} />
          </aside>
        </main>

        {showMobileHints && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close hints overlay"
              onClick={closeMobileHints}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            />

            <div className="absolute inset-x-4 top-20 bottom-4 z-10">
              <div className="flex h-full flex-col">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-foreground">AI Tutor Hints</h2>
                  <button
                    type="button"
                    onClick={closeMobileHints}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-foreground hover:bg-raised"
                    aria-label="Close hints"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>

                <div className="flex-1 overflow-hidden">
                  <HintPanel hints={mockQuestion.hints} />
                </div>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={openMobileHints}
          className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-inverse shadow-lg transition-all hover:scale-105 active:scale-95 lg:hidden"
          aria-label="Open hints"
        >
          <span className="material-symbols-outlined">psychology</span>
        </button>
      </div>

      <Footer progress={mockProgress} />
    </div>
  );
}
