import type { Session } from '@/lib/session-api';

// ── Subject display metadata ──────────────────────────────────────────────────

export interface SubjectMeta {
  icon: string; // material-symbols-outlined name
  text: string; // Tailwind text colour class
  bg: string; // Tailwind bg colour class
  label: string; // Human-readable name
}

const META_MAP: Record<string, SubjectMeta> = {
  mathematics: {
    icon: 'calculate',
    text: 'text-primary',
    bg: 'bg-primary-muted',
    label: 'Mathematics',
  },
  integrated_science: {
    icon: 'science',
    text: 'text-accent-green',
    bg: 'bg-accent-green-muted',
    label: 'Integrated Science',
  },
  english: {
    icon: 'menu_book',
    text: 'text-accent-coral',
    bg: 'bg-accent-coral-muted',
    label: 'English',
  },
  kiswahili: {
    icon: 'translate',
    text: 'text-accent-blue',
    bg: 'bg-accent-blue-muted',
    label: 'Kiswahili',
  },
  social_studies: {
    icon: 'public',
    text: 'text-primary',
    bg: 'bg-primary-muted',
    label: 'Social Studies',
  },
  agriculture_and_nutrition: {
    icon: 'eco',
    text: 'text-accent-green',
    bg: 'bg-accent-green-muted',
    label: 'Agriculture & Nutrition',
  },
  creative_arts_and_sports: {
    icon: 'palette',
    text: 'text-accent-coral',
    bg: 'bg-accent-coral-muted',
    label: 'Creative Arts & Sports',
  },
  pre_technical_studies: {
    icon: 'construction',
    text: 'text-muted',
    bg: 'bg-raised',
    label: 'Pre-Technical Studies',
  },
  cre: {
    icon: 'church',
    text: 'text-accent-blue',
    bg: 'bg-accent-blue-muted',
    label: 'CRE',
  },
  ire: {
    icon: 'mosque',
    text: 'text-accent-blue',
    bg: 'bg-accent-blue-muted',
    label: 'IRE',
  },
  hre: {
    icon: 'temple_hindu',
    text: 'text-accent-coral',
    bg: 'bg-accent-coral-muted',
    label: 'HRE',
  },
  general: {
    icon: 'school',
    text: 'text-muted',
    bg: 'bg-raised',
    label: 'General',
  },
};

const FALLBACK: SubjectMeta = {
  icon: 'school',
  text: 'text-muted',
  bg: 'bg-raised',
  label: 'Subject',
};

export function subjectMeta(subject: string): SubjectMeta {
  return META_MAP[subject] ?? FALLBACK;
}

// ── Time helpers ──────────────────────────────────────────────────────────────

export function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── Week helpers ──────────────────────────────────────────────────────────────

/** Returns Mon→Sun of the current ISO week as local Date objects. */
export function getCurrentWeekDays(): Date[] {
  const now = new Date();
  const day = now.getDay(); // 0=Sun
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
  monday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// ── Session aggregates ────────────────────────────────────────────────────────

export function sessionsThisWeek(sessions: Session[]): number {
  const weekDays = getCurrentWeekDays();
  const monday = weekDays[0];
  const sunday = new Date(weekDays[6]);
  sunday.setHours(23, 59, 59, 999);
  return sessions.filter((s) => {
    const d = new Date(s.createdAt);
    return d >= monday && d <= sunday;
  }).length;
}

export function uniqueSubjectList(sessions: Session[]): string[] {
  return [...new Set(sessions.map((s) => s.subject))];
}

/** Returns the time-of-day greeting string. */
export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Computes the current consecutive-day study streak. */
export function computeStreak(sessions: Session[]): number {
  if (sessions.length === 0) return 0;
  const days = [
    ...new Set(
      sessions.map((s) => {
        const d = new Date(s.createdAt);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      }),
    ),
  ]
    .sort()
    .reverse();

  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  for (const dayStr of days) {
    const parts = dayStr.split('-').map(Number);
    const day = new Date(parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0);
    if (isSameDay(day, cursor)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
