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
    icon: 'travel_explore',
    title: 'Deep Dive',
    description:
      'Spend quality time on a topic. The AI asks Socratic questions, adapts to your pace, and never moves on until you truly understand.',
    iconBg: 'bg-primary/10',
    iconText: 'text-primary',
    hoverBg: 'group-hover:bg-primary',
    hoverText: 'group-hover:text-white',
  },
  {
    icon: 'bolt',
    title: 'Quickfire',
    description:
      'Rapid recall drills to cement what you know and expose the gaps. Perfect for revision when you only have 10 minutes.',
    iconBg: 'bg-accent-coral/10',
    iconText: 'text-accent-coral',
    hoverBg: 'group-hover:bg-accent-coral',
    hoverText: 'group-hover:text-white',
  },
  {
    icon: 'assignment',
    title: 'Mock Exam',
    description:
      'Full exam simulation — timed, no hints, fully graded. See your real score before exam day and know exactly what needs work.',
    iconBg: 'bg-warning/10',
    iconText: 'text-warning',
    hoverBg: 'group-hover:bg-warning',
    hoverText: 'group-hover:text-white',
  },
] as const;

function QuickActionCard({ action }: { action: QuickAction }) {
  const navigate = useNavigate();

  function handleStart() {
    if (action.title === 'Quickfire') {
      void navigate({ to: '/quickfire' });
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
      className="glass-card group flex cursor-pointer items-center gap-4 p-5 sm:p-6 transition-all duration-300 rounded-[24px] hover:bg-raised hover:-translate-y-1 hover:shadow-xl hover:border-border-hover active:scale-95"
    >
      <div
        className={cn(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm transition-all duration-300',
          action.iconBg,
          action.iconText,
          action.hoverBg,
          action.hoverText,
        )}
      >
        <span className="material-symbols-outlined text-2xl transition-transform duration-300 group-hover:scale-110">
          {action.icon}
        </span>
      </div>
      <div className="min-w-0">
        <h4 className="font-display text-base font-bold text-foreground tracking-tight">
          {action.title}
        </h4>
        <p className="text-sm text-muted mt-0.5">{action.description}</p>
      </div>
    </div>
  );
}

export function QuickStartRow() {
  return (
    <div className="grid gap-4 sm:gap-5 sm:grid-cols-3">
      {QUICK_ACTIONS.map((action) => (
        <QuickActionCard key={action.title} action={action} />
      ))}
    </div>
  );
}
