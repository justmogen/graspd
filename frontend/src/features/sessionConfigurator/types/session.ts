export type SessionModeId = 'quickfire' | 'deep-dive' | 'mock-exam';

export type AccentColor = 'blue' | 'coral' | 'green';

export interface SessionMode {
  id: SessionModeId;
  title: string;
  icon: string;
  description: string;
  tags: string[];
  accentColor: AccentColor;
}

// tailwind classes for the icons – keep in one place so the
// design system stays consistent across the app
export const ACCENT_STYLES: Record<AccentColor, string> = {
  blue: 'text-accent-blue bg-accent-blue-muted border-accent-blue/10',
  coral: 'text-accent-coral bg-accent-coral-muted border-accent-coral/10',
  green: 'text-accent-green bg-accent-green-muted border-accent-green/10',
};

// default mode list; pulled out of the component so it can be
// used in selectors, tests, etc.
export const SESSION_MODES: SessionMode[] = [
  {
    id: 'quickfire',
    title: 'Quickfire',
    icon: 'bolt',
    description: 'High‑intensity burst of questions. Best for rapid recall.',
    tags: ['15 Mins', '20 Qs'],
    accentColor: 'coral',
  },
  {
    id: 'deep-dive',
    title: 'Topic Deep Dive',
    icon: 'travel_explore',
    description: 'Comprehensive exploration of a single subject.',
    tags: ['45 Mins', 'Essay'],
    accentColor: 'blue',
  },
  {
    id: 'mock-exam',
    title: 'KNEC Mock Exam',
    icon: 'assignment',
    description: 'Full simulation of past papers under timed conditions.',
    tags: ['2 Hrs', 'Graded'],
    accentColor: 'green',
  },
];