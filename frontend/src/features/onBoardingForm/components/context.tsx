import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { Grade } from './data';

interface OnboardingContextType {
  fullName: string;
  grade: Grade;
  subjects: string[];
  studyGoal: number;
  setFullName: (s: string) => void;
  setGrade: (g: Grade) => void;
  toggleSubject: (id: string) => void;
  setStudyGoal: (n: number) => void;
  reset: () => void;
}

const OnboardingContext = createContext<OnboardingContextType | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [fullName, setFullName] = useState('');
  const [grade, setGrade] = useState<Grade>('7th');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [studyGoal, setStudyGoal] = useState(30);

  const toggleSubject = useCallback((id: string) => {
    setSubjects(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  }, []);

  const reset = useCallback(() => {
    setFullName('');
    setGrade('7th');
    setSubjects([]);
    setStudyGoal(30);
  }, []);

  return (
    <OnboardingContext.Provider
      value={{
        fullName,
        grade,
        subjects,
        studyGoal,
        setFullName,
        setGrade,
        toggleSubject,
        setStudyGoal,
        reset,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error('useOnboarding must be used within OnboardingProvider');
  }
  return ctx;
}