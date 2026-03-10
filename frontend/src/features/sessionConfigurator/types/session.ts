export type SessionModeId = 'quickfire' | 'deep-dive' | 'mock-exam' | 'general';

export type AccentColor = 'blue' | 'coral' | 'green' | 'amber';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface SessionMode {
  id: SessionModeId;
  title: string;
  icon: string;
  description: string;
  accentColor: AccentColor;
}

// tailwind classes for the icons – keep in one place so the
// design system stays consistent across the app
export const ACCENT_STYLES: Record<AccentColor, string> = {
  blue: 'text-accent-blue bg-accent-blue-muted border-accent-blue/10',
  coral: 'text-accent-coral bg-accent-coral-muted border-accent-coral/10',
  green: 'text-accent-green bg-accent-green-muted border-accent-green/10',
  amber: 'text-warning bg-warning-muted border-warning/10',
};

// default mode list; pulled out of the component so it can be
// used in selectors, tests, etc.
export const SESSION_MODES: SessionMode[] = [
  {
    id: 'quickfire',
    title: 'Quickfire',
    icon: 'bolt',
    description:
      'Rapid-fire questions to drill what you already know. Great for exam nerves, recall speed, and spotting gaps fast.',
    accentColor: 'coral',
  },
  {
    id: 'deep-dive',
    title: 'Topic Deep Dive',
    icon: 'travel_explore',
    description:
      'Go deep on one topic, step by step. The AI adapts to your level, asks follow-up questions, and never leaves you stuck.',
    accentColor: 'blue',
  },
  {
    id: 'mock-exam',
    title: 'Mock Exam',
    icon: 'assignment',
    description:
      'Full exam simulation — timed, no hints, and graded. See exactly how you would score before exam day.',
    accentColor: 'green',
  },
  {
    id: 'general',
    title: 'General Chat',
    icon: 'forum',
    description:
      'Ask anything, explore freely. Get a concept explained, get feedback on an essay, or just think through confusing ideas.',
    accentColor: 'amber',
  },
];
