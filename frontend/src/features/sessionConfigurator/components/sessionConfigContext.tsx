import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { SessionModeId } from '../types/session';

interface State {
  activeMode: SessionModeId;
  difficulty: number;
  subject: string;
  setActiveMode: (id: SessionModeId) => void;
  setDifficulty: (n: number) => void;
  setSubject: (s: string) => void;
  initializeSession: () => void;
}

const SessionConfiguratorContext = createContext<State | null>(null);

export function SessionConfiguratorProvider({ children }: { children: ReactNode }) {
  const [activeMode, setActiveMode] = useState<SessionModeId>('quickfire');
  const [difficulty, setDifficulty] = useState(50);
  const [subject, setSubject] = useState('Mathematics');

  const initializeSession = useCallback(() => {
    console.log('start session', { activeMode, difficulty, subject });
    // navigation / API call etc.
  }, [activeMode, difficulty, subject]);

  const value: State = {
    activeMode,
    difficulty,
    subject,
    setActiveMode,
    setDifficulty,
    setSubject,
    initializeSession,
  };

  return (
    <SessionConfiguratorContext.Provider value={value}>
      {children}
    </SessionConfiguratorContext.Provider>
  );
}

export function useSessionConfigurator(): State {
  const ctx = useContext(SessionConfiguratorContext);
  if (!ctx) {
    throw new Error('useSessionConfigurator must be used within a SessionConfiguratorProvider');
  }
  return ctx;
}