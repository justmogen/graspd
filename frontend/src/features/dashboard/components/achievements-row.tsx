/**
 * AchievementsRow
 *
 * Horizontal strip of achievement badge icons earned based on session
 * milestones (first session, 5 sessions, streak 3 days, etc.).
 * Locked achievements render as faded outlines.
 */

import { cn } from '@/lib/cn';
import type { Session } from '@/lib/session-api';
import { computeStreak } from '../utils';

interface Achievement {
  icon: string;
  label: string;
  earned: boolean;
  earnedBg: string;
  earnedText: string;
}

function buildAchievements(sessions: Session[]): Achievement[] {
  const total = sessions.length;
  const streak = computeStreak(sessions);

  return [
    {
      icon: 'emoji_events',
      label: 'First session',
      earned: total >= 1,
      earnedBg: 'bg-primary-muted',
      earnedText: 'text-primary',
    },
    {
      icon: 'military_tech',
      label: '5 sessions',
      earned: total >= 5,
      earnedBg: 'bg-accent-blue-muted',
      earnedText: 'text-accent-blue',
    },
    {
      icon: 'local_fire_department',
      label: '3-day streak',
      earned: streak >= 3,
      earnedBg: 'bg-accent-coral-muted',
      earnedText: 'text-accent-coral',
    },
    {
      icon: 'verified',
      label: '10 sessions',
      earned: total >= 10,
      earnedBg: 'bg-accent-green-muted',
      earnedText: 'text-accent-green',
    },
    {
      icon: 'workspace_premium',
      label: '7-day streak',
      earned: streak >= 7,
      earnedBg: 'bg-primary-muted',
      earnedText: 'text-primary',
    },
  ];
}

interface AchievementsRowProps {
  sessions: Session[];
}

export function AchievementsRow({ sessions }: AchievementsRowProps) {
  const achievements = buildAchievements(sessions);

  return (
    <div>
      <h3 className="mb-4 text-[10px] font-bold uppercase tracking-widest text-faint">
        Achievements
      </h3>

      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
        {achievements.map((a) => (
          <div
            key={a.icon}
            title={a.label}
            className={cn(
              'flex h-14 min-w-14 items-center justify-center rounded-full border transition-all',
              a.earned
                ? [a.earnedBg, a.earnedText, 'border-transparent']
                : 'border-border bg-raised text-faint opacity-50',
            )}
          >
            <span className="material-symbols-outlined">{a.icon}</span>
          </div>
        ))}

        {/* Placeholder slot */}
        <div className="flex h-14 min-w-14 items-center justify-center rounded-full border-2 border-dashed border-border text-faint">
          <span className="material-symbols-outlined">add</span>
        </div>
      </div>
    </div>
  );
}
