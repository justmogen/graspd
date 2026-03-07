//renders the three learning goal options and handles selection logic. Used in GoalsPage component of onboarding sequence.

import { BookOpen, Layers, Trophy } from 'lucide-react';

import type { LearningGoal } from '../../store/useOnboardingStore';
import { GOALS_CONFIG } from '../data';
import { PreferenceSelector } from './preferenceSelector';

// ─── Types ──────────────────────────────────────────────────────────────────

interface GoalSelectorProps {
  selected: LearningGoal | null;
  onSelect: (goal: LearningGoal) => void;
}

// ── Icon map ──────────────────────────────────────────────────────────────────

const GOAL_ICONS: Record<LearningGoal, React.ReactNode> = {
  understand: <BookOpen size={22} />,
  exams: <Trophy size={22} />,
  both: <Layers size={22} />,
};

// ─── Component ──────────────────────────────────────────────────────────────

export function GoalSelector({ selected, onSelect }: GoalSelectorProps) {
  return (
    <div className="flex flex-col gap-3" role="radiogroup" aria-label="Select your learning goal">
      {GOALS_CONFIG.map((goal) => (
        <PreferenceSelector
          key={goal.id}
          icon={GOAL_ICONS[goal.id]}
          title={goal.title}
          description={goal.description}
          selected={selected === goal.id}
          onSelect={() => onSelect(goal.id)}
          accentColor={goal.accentColor}
          bgColor={goal.bgColor}
          borderColor={goal.borderColor}
        />
      ))}
    </div>
  );
}
