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
      'Fast-paced question bursts designed to sharpen recall and test knowledge under pressure.',
    accentColor: 'coral',
  },
  {
    id: 'deep-dive',
    title: 'Topic Deep Dive',
    icon: 'travel_explore',
    description: 'Focused exploration of a single subject with progressively challenging concepts.',
    accentColor: 'blue',
  },
  {
    id: 'mock-exam',
    title: 'Mock Exam',
    icon: 'assignment',
    description:
      'Authentic exam simulation with past papers, strict timing, and performance scoring.',
    accentColor: 'green',
  },
  {
    id: 'general',
    title: 'General Chat',
    icon: 'forum',
    description:
      'Open-ended AI assistant for explanations, essay feedback, and exploratory learning.',
    accentColor: 'amber',
  },
];
