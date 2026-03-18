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

/** Returns the time-of-day greeting string. */
export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
