export interface Question {
  id: number;
  text: string;
  marks: number;
  options: QuestionOption[];
  hints: Hint[];
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Hint {
  title: string;
  content: string;
  isLocked: boolean;
}

export interface QuestionState {
  questionId: number;
  selectedAnswer: string | null;
  isFlagged: boolean;
  timeSpent: number;
}

export interface ProgressData {
  completed: number;
  total: number;
  score: number;
  timeRemaining: string;
}

// export interface QuickfirePageProps {
//   // Add props when connecting to backend
// }

export interface QuestionCardProps {
  question: Question;
  selectedAnswer: string | null;
  onAnswerSelect: (optionId: string) => void;
  currentQuestionId: number;
  onPrevious: () => void;
  onNext: () => void;
  canGoPrevious: boolean;
  canGoNext: boolean;
  totalQuestions: number;
}

export interface QuestionMapProps {
  questionStates: QuestionState[];
  currentQuestion: number;
  onQuestionSelect: (questionId: number) => void;
}

export interface HintPanelProps {
  hints: Hint[];
}

export interface HintCardProps {
  hint: Hint;
  isExpanded: boolean;
  onToggle: () => void;
  timeToUnlock?: number;
}

export interface FooterProps {
  progress: ProgressData;
}
