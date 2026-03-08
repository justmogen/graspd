import type { DifficultyLevel } from '../types/session';

export const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Pre-Technical Studies',
  'Kiswahili',
  'Language Activities',
  'Integrated Science',
  'CRE',
  'IRE',
  'Creative Arts & Sports',
  'Agriculture',
];

export interface DifficultyOption {
  label: string;
  value: DifficultyLevel;
  level: number;
  active: string;
  idle: string;
  barColor: string;
}

export const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  {
    label: 'Easy',
    value: 'easy',
    level: 1,
    active: 'bg-accent-green-muted text-accent-green border-accent-green/30',
    idle: 'bg-sunken text-muted border-border hover:border-border-hover hover:bg-raised',
    barColor: 'bg-accent-green',
  },
  {
    label: 'Medium',
    value: 'medium',
    level: 2,
    active: 'bg-warning-muted text-warning border-warning/30',
    idle: 'bg-sunken text-muted border-border hover:border-border-hover hover:bg-raised',
    barColor: 'bg-warning',
  },
  {
    label: 'Hard',
    value: 'hard',
    level: 3,
    active: 'bg-accent-coral-muted text-accent-coral border-accent-coral/30',
    idle: 'bg-sunken text-muted border-border hover:border-border-hover hover:bg-raised',
    barColor: 'bg-accent-coral',
  },
];

export const TIMER_PRESETS = [
  { label: '30 min', minutes: 30 },
  { label: '1 hr', minutes: 60 },
  { label: '1.5 hr', minutes: 90 },
  { label: '2 hr', minutes: 120 },
  { label: '3 hr', minutes: 180 },
  { label: '4 hr', minutes: 240 },
];
