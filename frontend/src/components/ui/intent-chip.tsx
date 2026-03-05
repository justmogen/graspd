/**
 * A small pill badge that indicates the current interaction mode.
 */

import { Brain, FileQuestion, BookOpen, CheckSquare } from 'lucide-react';

import { cn } from '@/lib/cn';

type Intent = 'tutoring' | 'exam_practice' | 'explanation' | 'check_work';

interface IntentChipProps {
  intent: Intent;
  className?: string;
}

const INTENT_CONFIG: Record<Intent, { label: string; Icon: typeof Brain }> = {
  tutoring: { label: 'Tutoring', Icon: Brain },
  exam_practice: { label: 'Exam Practice', Icon: FileQuestion },
  explanation: { label: 'Explanation', Icon: BookOpen },
  check_work: { label: 'Check Work', Icon: CheckSquare },
};

export function IntentChip({ intent, className }: IntentChipProps) {
  const { label, Icon } = INTENT_CONFIG[intent];

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 rounded-full px-3 py-1.5',
        'bg-primary/15 border border-primary/25 text-primary',
        'text-xs font-bold whitespace-nowrap select-none',
        className,
      )}
    >
      <Icon size={13} />
      {label}
    </div>
  );
}
