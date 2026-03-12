/**
 * QuickStartRow
 *
 * Horizontally-scrollable strip of four mode cards:
 *   Deep Dive · Quickfire · Mock Exam · General Chat
 *
 * Each card navigates to the appropriate route.
 */

import { useNavigate } from '@tanstack/react-router';

import { cn } from '@/lib/cn';

interface QuickAction {
  icon: string;
  title: string;
  description: string;
  iconBg: string;
  iconText: string;
  hoverBg: string;
  hoverText: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    icon: 'zoom_in',
    title: 'Deep Dive',
    description: 'Focus for 90 mins with AI-curated active recall.',
    iconBg: 'bg-primary-muted',
    iconText: 'text-primary',
    hoverBg: 'group-hover:bg-primary',
    hoverText: 'group-hover:text-white',
  },
  {
    icon: 'bolt',
    title: 'Quickfire',
    description: 'Rapid flashcard drill for 10–15 minute gaps.',
    iconBg: 'bg-accent-coral-muted',
    iconText: 'text-accent-coral',
    hoverBg: 'group-hover:bg-accent-coral',
    hoverText: 'group-hover:text-white',
  },
  {
    icon: 'quiz',
    title: 'Mock Exam',
    description: 'Simulated exam environment for upcoming finals.',
    iconBg: 'bg-warning-muted',
    iconText: 'text-warning',
    hoverBg: 'group-hover:bg-warning',
    hoverText: 'group-hover:text-white',
  },
  {
    icon: 'forum',
    title: 'General Chat',
    description: 'Ask the AI any question about your syllabus.',
    iconBg: 'bg-accent-blue-muted',
    iconText: 'text-accent-blue',
    hoverBg: 'group-hover:bg-accent-blue',
    hoverText: 'group-hover:text-white',
  },
] as const;

function QuickActionCard({ action }: { action: QuickAction }) {
  const navigate = useNavigate();

  function handleStart() {
    if (action.title === 'Quickfire') {
      void navigate({ to: '/quickfire' });
    } else if (action.title === 'General Chat') {
      void navigate({ to: '/tutoring' });
    } else {
      void navigate({ to: '/sessionConfig' });
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleStart}
      onKeyDown={(e) => e.key === 'Enter' && handleStart()}
      className="glass-card group min-w-64 flex-1 cursor-pointer p-6 transition-all hover:-translate-y-1"
    >
      <div
        className={cn(
          'mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-all',
          action.iconBg,
          action.iconText,
          action.hoverBg,
          action.hoverText,
        )}
      >
        <span className="material-symbols-outlined">{action.icon}</span>
      </div>

      <h4 className="font-display font-bold text-foreground mb-1">{action.title}</h4>
      <p className="mb-6 text-xs text-muted">{action.description}</p>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleStart();
        }}
        className="w-full rounded-lg bg-raised py-2 text-sm font-bold text-foreground transition-colors hover:bg-sunken"
      >
        Start
      </button>
    </div>
  );
}

export function QuickStartRow() {
  return (
    <div className="flex gap-4 overflow-x-auto pb-1 scrollbar-hide">
      {QUICK_ACTIONS.map((action) => (
        <QuickActionCard key={action.title} action={action} />
      ))}
    </div>
  );
}
