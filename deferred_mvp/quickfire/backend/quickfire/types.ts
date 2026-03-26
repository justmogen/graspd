/**
 * TypeScript interfaces for QuickFire feature
 */

export interface QuestionOption {
  id: string; // "A", "B", "C", "D"
  text: string;
}

export interface GeneratedQuestion {
  questionText: string;
  options: QuestionOption[];
  correctAnswer: string;
  marks: number;
  bloomLevel?: number | undefined;
  subStrand?: string | undefined;
  sourceChunkId?: string | undefined;
}

export interface QuickFireSessionWithQuestions {
  session: {
    id: string;
    subject: string;
    grade: number;
    difficulty: 'easy' | 'medium' | 'hard';
    timerMinutes: number;
    questionCount: number;
    status: 'in_progress' | 'completed' | 'abandoned' | 'timed_out';
    startedAt: string;
    expiresAt: string;
  };
  questions: Array<{
    id: string;
    questionNumber: number;
    questionText: string;
    questionType: 'multiple_choice';
    options: QuestionOption[];
    marks: number;
    bloomLevel?: number | undefined;
    subStrand?: string | undefined;
  }>;
}

export interface AnswerEvaluation {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  marks: number;
  earnedMarks: number;
}

export interface SessionSummary {
  totalQuestions: number;
  answered: number;
  skipped: number;
  correct: number;
  incorrect: number;
  scorePercentage: number;
  totalMarks: number;
  earnedMarks: number;
}

export interface SessionResults {
  session: {
    id: string;
    subject: string;
    grade: number;
    difficulty: 'easy' | 'medium' | 'hard';
    status: 'completed' | 'timed_out' | 'abandoned';
    completedAt: string;
    timeSpentSeconds: number;
  };
  summary: SessionSummary;
  questions: Array<{
    id: string;
    questionNumber: number;
    questionText: string;
    options: QuestionOption[];
    correctAnswer: string;
    studentAnswer: string | null;
    isCorrect: boolean | null;
    aiExplanation: string | null;
    marks: number;
    isFlagged: boolean;
    answeredAt: string | null;
  }>;
}

export interface QuestionHint {
  id: string;
  hintNumber: number;
  hintText: string;
}

export interface QuestionSolution {
  solutionText: string;
}
